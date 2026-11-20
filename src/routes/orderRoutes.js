const express = require('express');
const router = express.Router();
const { dbGet, dbAll, dbRun, db } = require('../config/database');
const { uploadProof } = require('../middlewares/upload');

// Helper untuk format kode pesanan: CRG-YYYYMMDD-XXX
const generateOrderCode = async () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const datePrefix = `CRG-${year}${month}${day}-`;

  const lastOrder = await dbGet(
    `SELECT order_code FROM orders WHERE order_code LIKE ? ORDER BY id DESC LIMIT 1`,
    [`${datePrefix}%`]
  );

  let nextSequence = 1;
  if (lastOrder && lastOrder.order_code) {
    const parts = lastOrder.order_code.split('-');
    if (parts.length === 3) {
      const parsedSeq = parseInt(parts[2], 10);
      if (!isNaN(parsedSeq)) {
        nextSequence = parsedSeq + 1;
      }
    }
  }

  const sequenceFormatted = String(nextSequence).padStart(3, '0');
  return `${datePrefix}${sequenceFormatted}`;
};

// POST /api/orders - Publik (Pembeli): Membuat Pesanan Baru & Konfirmasi QRIS
router.post('/', uploadProof.single('payment_proof'), async (req, res) => {
  try {
    const { customer_name, customer_phone, notes, cart_data } = req.body;

    if (!customer_name || !customer_name.trim()) {
      return res.status(400).json({ success: false, message: 'Nama pemesan wajib diisi.' });
    }

    if (!customer_phone || !customer_phone.trim()) {
      return res.status(400).json({ success: false, message: 'Nomor WhatsApp/HP wajib diisi untuk konfirmasi pengambilan.' });
    }

    let parsedCart = [];
    try {
      parsedCart = typeof cart_data === 'string' ? JSON.parse(cart_data) : cart_data;
    } catch (e) {
      return res.status(400).json({ success: false, message: 'Format data keranjang pesanan tidak valid.' });
    }

    if (!Array.isArray(parsedCart) || parsedCart.length === 0) {
      return res.status(400).json({ success: false, message: 'Keranjang belanja masih kosong.' });
    }

    // Validasi menu, ketersediaan stok, dan hitung subtotal dari DB
    const validatedItems = [];
    let calculatedTotal = 0;

    for (const item of parsedCart) {
      const menu = await dbGet('SELECT * FROM menus WHERE id = ?', [item.menu_id]);
      if (!menu) {
        return res.status(400).json({ success: false, message: `Menu dengan ID ${item.menu_id} tidak ditemukan.` });
      }

      // FR-01: Menu berstatus Habis otomatis ditolak
      if (menu.is_available !== 1) {
        return res.status(400).json({
          success: false,
          message: `Maaf, menu "${menu.name}" baru saja habis. Silakan sesuaikan keranjang belanja Anda.`
        });
      }

      const qty = parseInt(item.quantity, 10);
      if (isNaN(qty) || qty <= 0) {
        return res.status(400).json({ success: false, message: `Kuantitas untuk menu "${menu.name}" tidak valid.` });
      }

      const subtotal = menu.price * qty;
      calculatedTotal += subtotal;

      validatedItems.push({
        menu_id: menu.id,
        menu_name: menu.name,
        quantity: qty,
        unit_price: menu.price,
        subtotal: subtotal,
        notes: item.notes ? item.notes.trim() : ''
      });
    }

    const orderCode = await generateOrderCode();
    const paymentProofPath = req.file ? `/uploads/proofs/${req.file.filename}` : null;

    // Simpan order dan order_items dalam transaksi SQLite
    await new Promise((resolve, reject) => {
      db.serialize(async () => {
        try {
          db.run('BEGIN TRANSACTION');

          const orderInsert = await dbRun(
            `INSERT INTO orders (
              order_code, customer_name, customer_phone, total_amount, payment_proof, 
              payment_status, order_status, notes
            ) VALUES (?, ?, ?, ?, ?, 'pending_verification', 'pending', ?)`,
            [
              orderCode,
              customer_name.trim(),
              customer_phone.trim(),
              calculatedTotal,
              paymentProofPath,
              notes ? notes.trim() : null
            ]
          );

          const orderId = orderInsert.lastID;

          for (const it of validatedItems) {
            await dbRun(
              `INSERT INTO order_items (order_id, menu_id, menu_name, quantity, unit_price, subtotal, notes)
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [orderId, it.menu_id, it.menu_name, it.quantity, it.unit_price, it.subtotal, it.notes]
            );
          }

          db.run('COMMIT', (commitErr) => {
            if (commitErr) reject(commitErr);
            else resolve(orderId);
          });
        } catch (err) {
          db.run('ROLLBACK');
          reject(err);
        }
      });
    });

    return res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dibuat dan masuk ke antrean Cireng 45.',
      order_code: orderCode,
      total_amount: calculatedTotal
    });
  } catch (error) {
    console.error('Error saat membuat pesanan:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat pesanan. Silakan coba beberapa saat lagi.' });
  }
});

// GET /api/orders/track/:order_code - Publik: Pelacakan Status Pesanan Real-time
router.get('/track/:order_code', async (req, res) => {
  try {
    const code = req.params.order_code.toUpperCase().trim();
    const order = await dbGet('SELECT * FROM orders WHERE order_code = ?', [code]);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Kode pesanan tidak ditemukan. Mohon periksa kembali kode Anda.' });
    }

    const items = await dbAll('SELECT * FROM order_items WHERE order_id = ?', [order.id]);

    return res.json({
      success: true,
      data: {
        ...order,
        items
      }
    });
  } catch (error) {
    console.error('Error saat melacak pesanan:', error);
    return res.status(500).json({ success: false, message: 'Gagal memeriksa status pesanan.' });
  }
});

module.exports = router;

