# PRODUCT REQUIREMENTS DOCUMENT (PRD)
**Nama Produk:** Sistem Pemesanan Digital & Antrean Berbasis Web – UMKM Cireng 45  
**Versi Dokumen:** 1.0  
**Tanggal:** 20 November 2026  
**Disusun oleh:** Tim Capstone TIF-731 (Alima Aprilia, Dzati Baijah, Mufida Rahma, Sabrina Artanti)  
**Mitra UMKM:** Cireng 45 (Jl. Fatahillah, Watubelah, Kec. Sumber, Kab. Cirebon)  
**Kontak WhatsApp Gerai:** 0889-7194-7908 (Teh Awul & Teh Egi)  

---

## 1. Ringkasan Eksekutif & Latar Belakang
UMKM Cireng 45 mengalami penumpukan antrean fisik pada jam sibuk (11.00–13.00 WIB) karena produk digoreng *fresh* setelah dipesan (*made-to-order*) dengan rata-rata waktu layanan ±10 menit per pembeli. Pencatatan pesanan dan stok masih dilakukan secara manual, yang menyebabkan fenomena *balking* (mengurungkan niat antre) dan *reneging* (membatalkan pesanan yang belum digoreng karena ketidakpastian waktu tunggu).

**Solusi:** Aplikasi web responsif berbasis *mobile-first* dengan model **Pre-Order & Self Pick-Up** tanpa perlu instalasi aplikasi. Pelanggan memindai QR Code, memesan, membayar via QRIS statis gerai, dan memantau notifikasi status pesanan secara *real-time* (*Diterima* → *Sedang Digoreng* → *Siap Diambil*).

---

## 2. Tujuan & Metrik Keberhasilan (Success Metrics)
| Indikator | Target | Metode Pengukuran |
| :--- | :--- | :--- |
| **Kelengkapan Fitur Must-Have** | 100% berjalan saat UAT | UAT Checklist bersama mitra (Teh Awul & Teh Egi) |
| **Tingkat Kelulusan Test Case** | ≥ 95% kasus uji kritis lulus | Test Case Document & Bug Tracking Log |
| **Skor Kegunaan (Usability)** | Skor SUS ≥ 68 | Kuesioner System Usability Scale (20 pembeli + 2 penjual) |
| **Keamanan Aplikasi** | 0 kerentanan kritis (SQLi, XSS) | Penetration testing dasar (OWASP Top 10) |
| **Performa Muat Halaman** | < 3 detik pada jaringan seluler | Pengujian beban & kecepatan muat halaman menu |
| **Penurunan Pembatalan** | Turun dari baseline ~90% menjadi ≤ 10% | Log pencatatan harian pesanan mitra |

---

## 3. Persona Pengguna
1. **Pembeli (Mahasiswa & Civitas Kampus sekitar Watubelah/Sumber):**
   - **Karakteristik:** Usia 19–23 tahun, terbiasa menggunakan *smartphone* dan QRIS, memiliki jeda waktu kuliah yang singkat.
   - **Kebutuhan:** Memesan dari jauh/luar kerumunan, melihat daftar menu & harga jelas, dan mendapat kepastian kapan pesanan siap diambil tanpa harus berdiri menunggu di depan gerai.
2. **Penjaga Gerai / Admin (Teh Awul & Teh Egi):**
   - **Karakteristik:** Sibuk menggoreng dan melayani pelanggan di gerai pada jam 11.00–13.00 WIB, mengakses sistem melalui browser Chrome di HP/laptop gerai.
   - **Kebutuhan:** Dasbor sederhana dengan notifikasi suara saat pesanan masuk, tombol ubah status sekali klik (*1-tap status update*), dan tombol cepat untuk menandai stok menu habis.

---

## 4. Spesifikasi Kebutuhan Fungsional (Functional Requirements)

### A. Sisi Pembeli (Customer Web App)
* **[FR-01] Katalog Menu & Ketersediaan Stok (Must):**
  * Menampilkan daftar menu cireng, foto produk, deskripsi singkat, harga, serta status stok (`Tersedia` / `Habis`).
  * Menu berstatus `Habis` otomatis tidak dapat ditambahkan ke keranjang.
* **[FR-02] Pemesanan & Keranjang Belanja (Must):**
  * Pembeli memilih item, menentukan kuantitas, menambahkan catatan opsional (misal: *level pedas / bumbu terpisah*), serta mengisi **Nama Pemesan** dan **Nomor WhatsApp/HP**.
* **[FR-03] Pembayaran QRIS Statis & Konfirmasi (Must):**
  * Menampilkan gambar/instruksi QRIS resmi Cireng 45 beserta total nominal yang harus dibayar.
  * Pembeli mengunggah bukti transfer/pembayaran atau menekan tombol konfirmasi pembayaran sebelum pesanan masuk ke antrean produksi.
* **[FR-04] Kode Pesanan & Pelacakan Status (Must):**
  * Sistem menghasilkan kode pesanan unik (contoh: `CRG-001`) setelah pesanan dikirim.
  * Halaman pelacakan menampilkan progres pesanan: `Menunggu Konfirmasi Bayar` → `Diterima` → `Sedang Digoreng` → `Siap Diambil` → `Selesai`.
* **[FR-05] Notifikasi Perubahan Status (Must):**
  * Pembaruan status otomatis pada halaman pelacakan (*auto-polling* / WebSocket) disertai banner/audio alert atau Web Push Notification browser ketika status berubah menjadi `Sedang Digoreng` dan `Siap Diambil`.
* **[FR-08] Akses via QR Code (Must):**
  * URL aplikasi dapat diakses langsung melalui pemindaian QR Code yang dicetak pada *stand* akrilik gerai dan tautan bio media sosial Cireng 45.

### B. Sisi Penjual (Admin / Kasir Dashboard)
* **[FR-06] Manajemen Antrean Pesanan Real-Time (Must):**
  * Dasbor menampilkan daftar pesanan masuk secara *real-time* dilengkapi **notifikasi suara (alarm)** saat ada pesanan baru agar penjaga gerai tidak terlewat.
  * Penjual dapat memverifikasi pembayaran QRIS dan mengubah status pesanan dengan tombol aksi cepat (`Terima` → `Goreng` → `Siap Diambil` → `Selesai`).
* **[FR-07] Manajemen Menu & Stok Harian (Should):**
  * CRUD data menu (tambah, ubah harga, hapus) dan *toggle switch* cepat untuk mengubah status stok (`Tersedia` / `Habis`).
* **[FR-09] Pembatalan Pesanan oleh Penjual (Should):**
  * Penjual dapat membatalkan pesanan dengan memilih/menuliskan alasan (misal: *bahan baku habis mendadak / bukti QRIS tidak valid*), dan status tersebut langsung tampil di layar pembeli.
* **[FR-10] Rekapitulasi Penjualan Harian (Could):**
  * Ringkasan sederhana total pendapatan harian, jumlah pesanan sukses, dan menu terlaris.

---

## 5. Kebutuhan Non-Fungsional (Non-Functional Requirements)
* **[NFR-01] UI/UX & Responsivitas (Must):** Desain *mobile-first* berbahasa Indonesia yang bersih, kontras tinggi, tombol berukuran besar (mudah ditekan saat tangan sibuk di gerai), dan ringan di browser seluler.
* **[NFR-02] Keamanan (Must):** Autentikasi admin menggunakan *password hashing* (Bcrypt/Argon2), proteksi CSRF, sanitasi input untuk mencegah XSS, dan *prepared statements* (ORM/PDO) untuk mencegah SQL Injection.
* **[NFR-03] Privasi Data (Must):** Minimalisasi data pelanggan (hanya nama dan nomor kontak untuk identifikasi pengambilan pesanan), tanpa pengumpulan data sensitif dan tidak dibagikan ke pihak ketiga.
* **[NFR-04] Keandalan & Ketersediaan (Should):** Stabil menangani lonjakan trafik bersamaan pada jam sibuk (11.00–13.00 WIB) serta memiliki mekanisme *auto-reconnect/reload* jika koneksi seluler sempat terputus.

---

## 6. Batasan Ruang Lingkup (Out of Scope)
1. Bukan aplikasi *native* Android/iOS (murni berbasis web responsif).
2. Hanya melayani metode **Pre-Order & Self Pick-Up** di 1 gerai (tidak ada fitur kurir/delivery).
3. Tidak menggunakan integrasi *payment gateway* otomatis (menggunakan QRIS statis milik gerai dengan verifikasi manual oleh penjual).
4. Tidak mencakup pencatatan akuntansi lengkap maupun manajemen stok bahan baku mentah (tepung/minyak).