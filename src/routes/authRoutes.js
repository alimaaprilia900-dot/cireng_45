const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { dbGet } = require('../config/database');

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username dan password wajib diisi.' });
    }

    const user = await dbGet('SELECT * FROM users WHERE username = ?', [username]);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Username atau password salah.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Username atau password salah.' });
    }

    // Set session
    req.session.user = {
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role
    };

    return res.json({
      success: true,
      message: 'Login berhasil.',
      user: req.session.user
    });
  } catch (error) {
    console.error('Error saat login:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server saat login.' });
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Gagal keluar dari sesi.' });
    }
    res.clearCookie('cireng45_session');
    return res.json({ success: true, message: 'Berhasil keluar (logout).' });
  });
});

// GET /api/auth/me
router.get('/me', (req, res) => {
  if (req.session && req.session.user) {
    return res.json({ success: true, user: req.session.user });
  }
  return res.status(401).json({ success: false, message: 'Belum login.' });
});

module.exports = router;

