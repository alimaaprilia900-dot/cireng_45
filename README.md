# 🥟 Sistem Pemesanan Digital & Antrean Berbasis Web – UMKM Cireng 45

> **Capstone Project TIF-731 (UMC - Universitas Muhammadiyah Cirebon)**  
> **Mitra UMKM:** Cireng 45 (Jl. Fatahillah, Watubelah, Kec. Sumber, Kab. Cirebon)  
> **Model Layanan:** *Pre-Order & Self Pick-Up* (Mobile-First Web App, Tanpa Perlu Instalasi)

---

## 🎯 Latar Belakang & Solusi
Gerai UMKM Cireng 45 mengalami antrean padat terutama pada jam makan siang (11.00–13.00 WIB) karena cireng digoreng secara dadakan (*made-to-order*) dengan waktu tunggu rata-rata ±10 menit per pesanan.

Aplikasi ini mengatasi kendala *balking* dan *reneging* melalui:
1. **Pemesanan Mandiri via Browser:** Pelanggan memindai QR Code di gerai atau membuka link web, memilih varian cireng, dan membayar via QRIS.
2. **Pelacakan Antrean Real-Time (FR-04, FR-05):** Pembaruan status pesanan (*Menunggu Konfirmasi* ➔ *Diterima* ➔ *Sedang Digoreng* ➔ *Siap Diambil* ➔ *Selesai*) disertai audio alert otomatis.
3. **Dasbor Kasir 1-Tap & Alarm Pesanan (FR-06):** Teh Awul & Teh Egi (penjaga gerai) menerima notifikasi suara instan saat ada pesanan masuk, dapat memverifikasi QRIS, serta mengubah status dalam 1 klik.
4. **Manajemen Stok Harian (FR-07):** Tombol *toggle switch* instan untuk menandai varian menu yang habis.
5. **Rekapitulasi Penjualan Harian (FR-10):** Ringkasan omset harian, jumlah transaksi sukses, dan peringkat varian cireng terlaris (*best seller*).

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

### 3. Menjalankan Uji Otomatis (Automated Test Suite)
```bash
npm test
```

---

## 📋 Struktur Menu Cireng 45
1. **Cireng Isi Ayam Suwir Pedas Mercon** (Rp 3.500) - *Best Seller*
2. **Cireng Isi Keju Lumer Mozarella** (Rp 3.500)
3. **Cireng Isi Bakso Pedas Rempah** (Rp 3.500)
4. **Cireng Isi Sosis Pedas Manis** (Rp 3.500)
5. **Cireng Isi Kornet Pedas Gurih** (Rp 3.500)
6. **Cireng Rujak Original (Porsi 10 pcs)** (Rp 15.000)
7. **Cireng Crispy Mini Bumbu Balado** (Rp 10.000)
8. **Es Teh Manis Jumbo Segar** (Rp 4.000)
9. **Es Jeruk Peras Asli** (Rp 5.000)

---

## 👥 Tim Pengembang (Capstone TIF-731)
- **Product Owner & UI/UX:** Alima Aprilia (`230511168`)
- **Scrum Master & Backend/DB:** Dzati Baijah (`230511105`)
- **Frontend Developer:** Mufida Rahma (`230511152`)
- **QA & Documentation:** Sabrina Artanti (`230511165`)
