const express = require('express');
const session = require('express-session');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

const { seedDatabase } = require('./src/models/seed');
const authRoutes = require('./src/routes/authRoutes');
const menuRoutes = require('./src/routes/menuRoutes');
const orderRoutes = require('./src/routes/orderRoutes');
const adminRoutes = require('./src/routes/adminRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Dukungan reverse proxy (Railway, Render, VPS Nginx)
app.set('trust proxy', 1);

// Middleware dasar
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Konfigurasi Session untuk Keamanan Admin
app.use(
  session({
    name: 'cireng45_session',
    secret: process.env.SESSION_SECRET || 'cireng-45-watubelah-rahasia-super-aman-2026',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false, // Set true jika menggunakan HTTPS di produksi
      maxAge: 24 * 60 * 60 * 1000 // 24 Jam
    }
  })
);

// File Statis (Frontend & Uploads) dengan anti-cache untuk HTML & JS agar selalu update
app.use(
  express.static(path.join(__dirname, 'public'), {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html') || filePath.endsWith('.js')) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      }
    }
  })
);

// Rute Navigasi Halaman Utama
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/track', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'track.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/menus', menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// Penanganan Kesalahan (Error Handling Middleware)
app.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'Ukuran file terlalu besar! Maksimal ukuran file adalah 2MB.'
    });
  }
  console.error('Unhandled Server Error:', err);
  return res.status(500).json({
    success: false,
    message: err.message || 'Terjadi kesalahan internal pada server.'
  });
});

// Boot Server & Inisialisasi Database
const startServer = async () => {
  try {
    await seedDatabase();
    app.listen(PORT, () => {
      console.log(`====================================================`);
      console.log(` Gerai Digital UMKM Cireng 45 berjalan aktif!`);
      console.log(` URL Pelanggan: http://localhost:${PORT}`);
      console.log(` URL Pelacakan: http://localhost:${PORT}/track`);
      console.log(` URL Dasbor Admin: http://localhost:${PORT}/admin`);
      console.log(` Akun Default Admin: admin / admin123`);
      console.log(`====================================================`);
    });
  } catch (error) {
    console.error('Gagal memulai server Cireng 45:', error);
  }
};

startServer();

