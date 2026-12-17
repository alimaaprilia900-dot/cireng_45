const express = require('express');
const router = express.Router();
const { dbGet, dbAll, pool } = require('../config/database');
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

// POST /api/orders - Publik (Pembeli): Membuat Pesanan Baru & Masuk Antrean MySQL
router.post('/', uploadProof.single('payment_proof'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { customer_name, customer_phone, notes, cart_data, payment_method } = req.body;

    const allowedMethods = ['qris', 'transfer', 'cod'];
    const selectedMethod = payment_method ? String(payment_method).toLowerCase().trim() : 'qris';
    if (!allowedMethods.includes(selectedMethod)) {
      return res.status(400).json({ success: false, message: 'Metode pembayaran tidak valid. Pilih QRIS, Transfer, atau COD.' });
    }

    if (!customer_name || !customer_name.trim()) {
      return res.status(400).json({ success: false, message: 'Nama pemesan wajib diisi.' });
    }

    if (!customer_phone || !customer_phone.trim()) {
      return res.status(400).json({ success: false, message: 'Nomor WhatsApp/HP wajib diisi untuk konfirmasi antrean.' });
    }

    let parsedCart = [];
    try {
      parsedCart = typeof cart_data === 'string' ? JSON.parse(cart_data) : cart_data;
    } catch (e) {
      return res.status(400).json({ success: false, message: 'Format data keranjang belanja tidak valid.' });
    }

    if (!Array.isArray(parsedCart) || parsedCart.length === 0) {
      return res.status(400).json({ success: false, message: 'Keranjang belanja masih kosong.' });
    }

    // Validasi menu, ketersediaan stok, dan hitung subtotal dari DB
    const validatedItems = [];
    let calculatedTotal = 0;

    for (const item of parsedCart) {
      const [menuRows] = await conn.execute('SELECT * FROM menus WHERE id = ?', [item.menu_id]);
      const menu = menuRows[0];

      if (!menu) {
        return res.status(400).json({ success: false, message: `Menu dengan ID ${item.menu_id} tidak ditemukan.` });
      }

      if (menu.is_available !== 1) {
        return res.status(400).json({
          success: false,
          message: `Maaf, varian "${menu.name}" baru saja habis. Silakan pilih varian cireng lainnya.`
        });
      }

      const qty = parseInt(item.quantity, 10);
      if (isNaN(qty) || qty <= 0) {
        return res.status(400).json({ success: false, message: `Jumlah pesanan untuk "${menu.name}" tidak valid.` });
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
    const paymentProofPath = selectedMethod !== 'cod' && req.file ? `/uploads/proofs/${req.file.filename}` : null;
    const initialPaymentStatus = selectedMethod === 'cod' ? 'unpaid' : 'pending_verification';

    // Transaksi ACID MySQL
    await conn.beginTransaction();

    const [orderResult] = await conn.execute(
      `INSERT INTO orders (
        order_code, customer_name, customer_phone, total_amount, payment_method, payment_proof, 
        payment_status, order_status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      [
        orderCode,
        customer_name.trim(),
        customer_phone.trim(),
        calculatedTotal,
        selectedMethod,
        paymentProofPath,
        initialPaymentStatus,
        notes ? notes.trim() : null
      ]
    );

    const orderId = orderResult.insertId;

    for (const it of validatedItems) {
      await conn.execute(
        `INSERT INTO order_items (order_id, menu_id, menu_name, quantity, unit_price, subtotal, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [orderId, it.menu_id, it.menu_name, it.quantity, it.unit_price, it.subtotal, it.notes]
      );
    }

    await conn.commit();
    console.log(`Pesanan baru berhasil disimpan di MySQL: ${orderCode} (${selectedMethod.toUpperCase()} - Rp ${calculatedTotal})`);

    return res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dikirim dan tersimpan di database Cireng 45.',
      order_code: orderCode,
      payment_method: selectedMethod,
      payment_status: initialPaymentStatus,
      total_amount: calculatedTotal
    });
  } catch (error) {
    await conn.rollback();
    console.error('Error saat membuat pesanan di MySQL:', error);
    return res.status(500).json({ success: false, message: 'Gagal memproses pesanan. Silakan coba kembali.' });
  } finally {
    conn.release();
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
