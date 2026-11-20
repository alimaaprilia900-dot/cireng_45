# 🥟 Sistem Pemesanan Digital & Antrean Berbasis Web – UMKM Cireng 45

> **Capstone Project TIF-731 (UMC - Universitas Muhammadiyah Cirebon)**  
> **Mitra UMKM:** Cireng 45 (Jl. Fatahillah, Watubelah, Kec. Sumber, Kab. Cirebon)  
> **Kontak WhatsApp Gerai:** [0889-7194-7908](https://wa.me/6288971947908)  
> **Model Layanan:** *Pre-Order & Self Pick-Up* (Mobile-First Web App, Tanpa Perlu Instalasi)

---

## 🎯 Latar Belakang & Solusi
Gerai UMKM Cireng 45 mengalami antrean padat terutama pada jam makan siang (11.00–13.00 WIB) karena cireng digoreng secara dadakan (*made-to-order*) dengan waktu tunggu rata-rata ±10 menit per pesanan.

Aplikasi ini mengatasi kendala *balking* dan *reneging* melalui:
1. **Pemesanan Mandiri via Browser:** Pelanggan memindai QR Code di gerai atau membuka link web, memilih varian cireng melimpah (mulai Rp 2.000), dan membayar via QRIS.
2. **Pelacakan Antrean Real-Time (FR-04, FR-05):** Pembaruan status pesanan (*Menunggu Konfirmasi* ➔ *Diterima* ➔ *Sedang Digoreng* ➔ *Siap Diambil* ➔ *Selesai*) disertai audio alert otomatis.
3. **Dasbor Kasir 1-Tap & Alarm Pesanan (FR-06):** Teh Awul & Teh Egi (penjaga gerai) menerima notifikasi suara instan saat ada pesanan masuk, dapat memverifikasi QRIS, serta mengubah status dalam 1 klik.
4. **Manajemen Stok Harian (FR-07):** Tombol *toggle switch* instan untuk menandai varian menu yang habis.
5. **Rekapitulasi Penjualan Harian (FR-10):** Ringkasan omset harian, jumlah transaksi sukses, dan peringkat varian cireng terlaris (*best seller*).

---

## 📋 Daftar Menu Resmi Cireng 45

### 🥟 Varian Cireng Isi (Start Rp 2.000)
- **Cireng Isi Ayam Suwir Pedas Mercon:** Rp 2.000
- **Cireng Isi Ayam Original Gurih:** Rp 2.000
- **Cireng Isi Bakso Pedas Rempah:** Rp 2.000
- **Cireng Isi Sosis Pedas Manis:** Rp 2.000
- **Cireng Isi Kornet Pedas Gurih:** Rp 2.000
- **Cireng Isi Ati Ampela Pedas Mercon:** Rp 2.000
- **Cireng Isi Usus Mercon Pedas:** Rp 2.000
- **Cireng Isi Abon Sapi Gurih:** Rp 2.000
- **Cireng Isi Keju Lumer Mozarella:** Rp 3.000 *(Spesial)*
- **Cireng Isi Jando Sapi Pedas:** Rp 3.000 *(Spesial Tetelan Sapi)*

### 🧀 Cireng Kuah
- **Cireng Kuah Keju Spesial:** Rp 10.000 *(Kuah keju creamy gurih pedas)*

### 🥤 Minuman Segar
- **Es Teh Sejahtera:** Rp 2.500
- **Es Jeruk Peras Asli:** Rp 5.000

---

## 💻 Tech Stack & Arsitektur
- **Backend:** Node.js (v18+) & Express.js (RESTful API + Session Auth)
- **Database:** SQLite 3 (Prepared Statements, zero configuration, ringan dan cepat)
- **Frontend:** HTML5, Tailwind CSS (Mobile-First Responsive), FontAwesome 6
- **Audio Synthesizer:** Browser Web Audio API (Chime, Fanfare, Alarm pesanan baru offline)
- **Keamanan:** Bcrypt password hashing, Prepared statements (Anti-SQLi), Input sanitization (Anti-XSS), proteksi batas upload berkas 2MB (Anti-DoS).

---

## 🚀 Cara Menjalankan Aplikasi

### 1. Jalankan Server
```bash
npm start
```
Server akan berjalan secara lokal di:
- **Halaman Pemesanan Pembeli:** `http://localhost:3000`
- **Pelacakan Antrean Pembeli:** `http://localhost:3000/track`
- **Dasbor Kasir / Admin:** `http://localhost:3000/admin`
- **Halaman Login Kasir:** `http://localhost:3000/login`

### 2. Kredensial Default Kasir / Admin
- **Username:** `admin`
- **Password:** `admin123`
- **Kontak WhatsApp Kasir:** `088971947908`

### 3. Menjalankan Uji Otomatis (Automated Test Suite)
```bash
npm test
```

---

## 👥 Tim Pengembang (Capstone TIF-731)
- **Product Owner & UI/UX:** Alima Aprilia (`230511168`)
- **Scrum Master & Backend/DB:** Dzati Baijah (`230511105`)
- **Frontend Developer:** Mufida Rahma (`230511152`)
- **QA & Documentation:** Sabrina Artanti (`230511165`)
