const express = require('express');
const router = express.Router();
const { dbAll, dbGet, dbRun } = require('../config/database');
const { requireAdmin } = require('../middlewares/authMiddleware');
const { uploadMenu } = require('../middlewares/upload');

// GET /api/menus - Publik: Mendapatkan semua menu
router.get('/', async (req, res) => {
  try {
    const menus = await dbAll('SELECT * FROM menus ORDER BY is_available DESC, category ASC, id ASC');
    return res.json({ success: true, data: menus });
  } catch (error) {
    console.error('Error saat mengambil daftar menu:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat menu cireng.' });
  }
});

// GET /api/menus/:id - Publik/Admin: Detail 1 menu
router.get('/:id', async (req, res) => {
  try {
    const menu = await dbGet('SELECT * FROM menus WHERE id = ?', [req.params.id]);
    if (!menu) {
      return res.status(404).json({ success: false, message: 'Menu tidak ditemukan.' });
    }
    return res.json({ success: true, data: menu });
  } catch (error) {
    console.error('Error saat mengambil detail menu:', error);
    return res.status(500).json({ success: false, message: 'Gagal memuat detail menu.' });
  }
});

// POST /api/menus - Admin: Tambah menu baru
router.post('/', requireAdmin, uploadMenu.single('image'), async (req, res) => {
  try {
    const { name, category, description, price, is_available } = req.body;
    if (!name || !price) {
      return res.status(400).json({ success: false, message: 'Nama menu dan harga wajib diisi.' });
    }

    const priceNum = parseInt(price, 10);
    if (isNaN(priceNum) || priceNum <= 0) {
      return res.status(400).json({ success: false, message: 'Harga harus berupa angka positif.' });
    }

    const imagePath = req.file ? `/uploads/menus/${req.file.filename}` : '/images/cireng-ayam-pedas.svg';
    const availableVal = is_available !== undefined ? (is_available === '1' || is_available === 1 || is_available === true ? 1 : 0) : 1;

    const result = await dbRun(
      `INSERT INTO menus (name, category, description, price, image_path, is_available) VALUES (?, ?, ?, ?, ?, ?)`,
      [name.trim(), category ? category.trim() : 'Cireng Isi', description ? description.trim() : '', priceNum, imagePath, availableVal]
    );

    const createdMenu = await dbGet('SELECT * FROM menus WHERE id = ?', [result.lastID]);
    return res.status(201).json({ success: true, message: 'Menu berhasil ditambahkan.', data: createdMenu });
  } catch (error) {
    console.error('Error saat menambahkan menu:', error);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan menu.' });
  }
});

// PUT /api/menus/:id - Admin: Ubah data menu
router.put('/:id', requireAdmin, uploadMenu.single('image'), async (req, res) => {
  try {
    const menuId = req.params.id;
    const existing = await dbGet('SELECT * FROM menus WHERE id = ?', [menuId]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Menu tidak ditemukan.' });
    }

    const { name, category, description, price, is_available } = req.body;
    const priceNum = price !== undefined ? parseInt(price, 10) : existing.price;
    const availableVal = is_available !== undefined ? (is_available === '1' || is_available === 1 || is_available === true ? 1 : 0) : existing.is_available;
    const imagePath = req.file ? `/uploads/menus/${req.file.filename}` : existing.image_path;

    await dbRun(
      `UPDATE menus SET name = ?, category = ?, description = ?, price = ?, image_path = ?, is_available = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [
        name ? name.trim() : existing.name,
        category ? category.trim() : existing.category,
        description !== undefined ? description.trim() : existing.description,
        priceNum,
        imagePath,
        availableVal,
        menuId
      ]
    );

    const updated = await dbGet('SELECT * FROM menus WHERE id = ?', [menuId]);
    return res.json({ success: true, message: 'Menu berhasil diperbarui.', data: updated });
  } catch (error) {
    console.error('Error saat memperbarui menu:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui menu.' });
  }
});

// PATCH /api/menus/:id/toggle-stock - Admin: Toggle ketersediaan stok menu (Tersedia / Habis)
router.patch('/:id/toggle-stock', requireAdmin, async (req, res) => {
  try {
    const menuId = req.params.id;
    const existing = await dbGet('SELECT * FROM menus WHERE id = ?', [menuId]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Menu tidak ditemukan.' });
    }

    const newStatus = existing.is_available === 1 ? 0 : 1;
    await dbRun('UPDATE menus SET is_available = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [newStatus, menuId]);

    return res.json({
      success: true,
      message: `Status stok menu "${existing.name}" berhasil diubah menjadi ${newStatus === 1 ? 'Tersedia' : 'Habis'}.`,
      is_available: newStatus
    });
  } catch (error) {
    console.error('Error saat toggle stok menu:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengubah status stok menu.' });
  }
});

// DELETE /api/menus/:id - Admin: Hapus menu
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const menuId = req.params.id;
    const existing = await dbGet('SELECT * FROM menus WHERE id = ?', [menuId]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Menu tidak ditemukan.' });
    }

    await dbRun('DELETE FROM menus WHERE id = ?', [menuId]);
    return res.json({ success: true, message: `Menu "${existing.name}" berhasil dihapus.` });
  } catch (error) {
    console.error('Error saat menghapus menu:', error);
    return res.status(500).json({ success: false, message: 'Gagal menghapus menu.' });
  }
});

module.exports = router;

