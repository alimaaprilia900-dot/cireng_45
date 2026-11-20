const express = require('express');
const router = express.Router();
const { dbGet, dbAll, dbRun } = require('../config/database');
const { requireAdmin } = require('../middlewares/authMiddleware');

// Semua rute di adminRoutes wajib login sebagai Admin
router.use(requireAdmin);

// GET /api/admin/orders - Mendapatkan antrean pesanan dengan filter status
router.get('/orders', async (req, res) => {
  try {
    const { status } = req.query;
    let query = 'SELECT * FROM orders ORDER BY id DESC';
    const params = [];

    if (status && status !== 'all') {
      if (status === 'active') {
        query = "SELECT * FROM orders WHERE order_status IN ('pending', 'accepted', 'cooking', 'ready') ORDER BY id DESC";
      } else {
        query = 'SELECT * FROM orders WHERE order_status = ? ORDER BY id DESC';
        params.push(status);
      }
    }

    const orders = await dbAll(query, params);

    // Dapatkan items untuk setiap pesanan
    const ordersWithItems = await Promise.all(
      orders.map(async (order) => {
        const items = await dbAll('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
        return { ...order, items };
      })
    );

    return res.json({ success: true, data: ordersWithItems });
  } catch (error) {
    console.error('Error saat memuat antrean admin:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat antrean pesanan.' });
  }
});

// GET /api/admin/orders/check-new - Endpoint ringan untuk mendeteksi pesanan baru & memicu alarm audio
router.get('/orders/check-new', async (req, res) => {
  try {
    const latestPending = await dbGet(
      "SELECT id, order_code, customer_name, total_amount, created_at FROM orders WHERE order_status = 'pending' ORDER BY id DESC LIMIT 1"
    );
    const countPending = await dbGet(
      "SELECT COUNT(*) as count FROM orders WHERE order_status = 'pending'"
    );
    const countActive = await dbGet(
      "SELECT COUNT(*) as count FROM orders WHERE order_status IN ('pending', 'accepted', 'cooking', 'ready')"
    );

    return res.json({
      success: true,
      pendingCount: countPending ? countPending.count : 0,
      activeCount: countActive ? countActive.count : 0,
      latestPendingOrder: latestPending || null
    });
  } catch (error) {
    console.error('Error saat cek pesanan baru:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengecek notifikasi pesanan baru.' });
  }
});

// PATCH /api/admin/orders/:id/status - Update status pesanan (Terima -> Goreng -> Siap Diambil -> Selesai)
router.patch('/orders/:id/status', async (req, res) => {
  try {
    const orderId = req.params.id;
    const { order_status } = req.body;

    const validStatuses = ['pending', 'accepted', 'cooking', 'ready', 'completed'];
    if (!validStatuses.includes(order_status)) {
      return res.status(400).json({ success: false, message: 'Status pesanan tidak valid.' });
    }

    const order = await dbGet('SELECT * FROM orders WHERE id = ?', [orderId]);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }

    // Jika penjual menerima pesanan, otomatis verifikasi bukti bayar
    let paymentStatusUpdate = order.payment_status;
    if (order_status === 'accepted' && order.payment_status === 'pending_verification') {
      paymentStatusUpdate = 'verified';
    }

    await dbRun(
      'UPDATE orders SET order_status = ?, payment_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [order_status, paymentStatusUpdate, orderId]
    );

    const updated = await dbGet('SELECT * FROM orders WHERE id = ?', [orderId]);
    const items = await dbAll('SELECT * FROM order_items WHERE order_id = ?', [orderId]);

    return res.json({
      success: true,
      message: `Status pesanan ${order.order_code} berhasil diperbarui menjadi "${order_status}".`,
      data: { ...updated, items }
    });
  } catch (error) {
    console.error('Error saat memperbarui status pesanan:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui status pesanan.' });
  }
});

// PATCH /api/admin/orders/:id/cancel - Batalkan pesanan dengan alasan jelas
router.patch('/orders/:id/cancel', async (req, res) => {
  try {
    const orderId = req.params.id;
    const { cancel_reason } = req.body;

    if (!cancel_reason || !cancel_reason.trim()) {
      return res.status(400).json({ success: false, message: 'Alasan pembatalan wajib diisi agar pembeli mendapat kejelasan.' });
    }

    const order = await dbGet('SELECT * FROM orders WHERE id = ?', [orderId]);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }

    await dbRun(
      `UPDATE orders SET 
        order_status = 'cancelled', 
        payment_status = 'rejected', 
        cancel_reason = ?, 
        updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      [cancel_reason.trim(), orderId]
    );

    return res.json({
      success: true,
      message: `Pesanan ${order.order_code} berhasil dibatalkan.`,
      cancel_reason: cancel_reason.trim()
    });
  } catch (error) {
    console.error('Error saat membatalkan pesanan:', error);
    return res.status(500).json({ success: false, message: 'Gagal membatalkan pesanan.' });
  }
});

// GET /api/admin/recap - FR-10: Rekapitulasi penjualan harian
router.get('/recap', async (req, res) => {
  try {
    // Tanggal hari ini (format YYYY-MM-DD lokal)
    const todayStr = new Date().toISOString().split('T')[0];

    // Total pendapatan pesanan selesai hari ini
    const revenueRow = await dbGet(
      `SELECT COALESCE(SUM(total_amount), 0) as total_revenue 
       FROM orders 
       WHERE order_status = 'completed' AND date(created_at, 'localtime') = date('now', 'localtime')`
    );

    // Hitungan pesanan berdasarkan status hari ini
    const statsRow = await dbGet(
      `SELECT 
        COUNT(CASE WHEN order_status = 'completed' THEN 1 END) as completed_count,
        COUNT(CASE WHEN order_status IN ('pending', 'accepted', 'cooking', 'ready') THEN 1 END) as active_count,
        COUNT(CASE WHEN order_status = 'cancelled' THEN 1 END) as cancelled_count,
        COUNT(*) as total_orders
       FROM orders 
       WHERE date(created_at, 'localtime') = date('now', 'localtime')`
    );

    // Menu terlaris hari ini
    const bestSellersToday = await dbAll(
      `SELECT oi.menu_name, SUM(oi.quantity) as total_qty, SUM(oi.subtotal) as total_sales
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE o.order_status = 'completed' AND date(o.created_at, 'localtime') = date('now', 'localtime')
       GROUP BY oi.menu_name
       ORDER BY total_qty DESC
       LIMIT 5`
    );

    // Riwayat pesanan selesai hari ini
    const completedOrdersToday = await dbAll(
      `SELECT id, order_code, customer_name, customer_phone, total_amount, created_at, updated_at
       FROM orders
       WHERE order_status = 'completed' AND date(created_at, 'localtime') = date('now', 'localtime')
       ORDER BY id DESC`
    );

    return res.json({
      success: true,
      data: {
        date: todayStr,
        total_revenue: revenueRow ? revenueRow.total_revenue : 0,
        completed_count: statsRow ? statsRow.completed_count : 0,
        active_count: statsRow ? statsRow.active_count : 0,
        cancelled_count: statsRow ? statsRow.cancelled_count : 0,
        total_orders: statsRow ? statsRow.total_orders : 0,
        best_sellers: bestSellersToday || [],
        recent_completed: completedOrdersToday || []
      }
    });
  } catch (error) {
    console.error('Error saat rekapitulasi penjualan:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghasilkan rekapitulasi penjualan.' });
  }
});

module.exports = router;

