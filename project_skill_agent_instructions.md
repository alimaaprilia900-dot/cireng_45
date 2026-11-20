---
name: cireng45-ordering-system
description: Panduan arsitektur, standar kode, aturan bisnis, dan alur pengembangan Sistem Pemesanan Digital Berbasis Web UMKM Cireng 45 (Capstone Project TIF-731 UMC).
---

# SKILL: Sistem Pemesanan Digital UMKM Cireng 45

## 1. Konteks Proyek & Domain Bisnis
- **Mitra:** UMKM Cireng 45 (Jl. Fatahillah, Watubelah, Kec. Sumber, Kab. Cirebon).
- **Model Bisnis:** *Pre-Order & Self Pick-Up* berbasis web (tanpa instalasi aplikasi).
- **Masalah Utama:** Antrean panjang pukul 11.00–13.00 WIB karena proses penggorengan *made-to-order* (±10 menit/pesanan) dan pencatatan manual.
- **Target Pengguna:** Mahasiswa sekitar kampus (pembeli) dan penjaga gerai Teh Awul & Teh Egi (admin/kasir).

## 2. Arsitektur & Rekomendasi Tech Stack
Gunakan arsitektur **Monolith MVC + RESTful JSON API** yang ringan, mudah di-*deploy* ke shared hosting/VPS murah, dan familiar bagi tim:
- **Backend:** PHP 8.2+ (Laravel 11) atau Node.js (Express). *(Disarankan Laravel 11 karena built-in security, Blade/API, dan kemudahan deployment)*.
- **Database:** MySQL 8.0 / MariaDB.
- **Frontend:** HTML5, Tailwind CSS (Mobile-First Responsive), Vanilla JS / Alpine.js.
- **Real-Time Status & Notifikasi:** AJAX Polling ringan setiap 5–10 detik pada endpoint status pesanan + Web Audio API (alarm suara di halaman admin saat pesanan baru masuk) + Browser Notification API.

## 3. Skema Basis Data (Core Entities)
Pastikan relasi database mencakup entitas minimal berikut:
1. `users`: `id`, `name`, `username`, `password` (hashed), `role` (`admin`), `timestamps`.
2. `menus`: `id`, `name`, `description`, `price` (integer), `image_path`, `is_available` (boolean, default `true`), `timestamps`.
3. `orders`:
   - `id`, `order_code` (unik, format `CRG-YYYYMMDD-XXX`), `customer_name`, `customer_phone`
   - `total_amount` (integer), `payment_proof` (nullable string/path), `payment_status` (`unpaid`, `pending_verification`, `verified`, `rejected`)
   - `order_status` (`pending`, `accepted`, `cooking`, `ready`, `completed`, `cancelled`)
   - `cancel_reason` (nullable text), `notes` (nullable text), `timestamps`.
4. `order_items`: `id`, `order_id` (FK), `menu_id` (FK), `quantity`, `unit_price`, `subtotal`.

## 4. Aturan Bisnis & Alur State (State Machine)
1. **Validasi Menu:** Jangan izinkan pembuatan pesanan jika `is_available == false`.
2. **Alur Status Pesanan:**
   - Pembeli checkout → `payment_status = pending_verification`, `order_status = pending`.
   - Admin verifikasi QRIS & terima pesanan → `payment_status = verified`, `order_status = accepted`.
   - Admin mulai menggoreng → `order_status = cooking` *(memicu notifikasi ke pembeli)*.
   - Pesanan matang & siap → `order_status = ready` *(memicu notifikasi utama ke pembeli)*.
   - Pembeli mengambil pesanan di gerai dengan menunjukkan `order_code` → `order_status = completed`.
   - Jika ditolak/batal → `order_status = cancelled` dan wajib mengisi `cancel_reason`.
3. **Notifikasi Admin:** Halaman admin wajib memutar suara notifikasi (*audio chime*) ketika terdeteksi ada record baru dengan `order_status = pending`.

## 5. Standar Keamanan & Kualitas Kode
- **Bahasa Antarmuka:** 100% Bahasa Indonesia yang ramah dan jelas untuk UMKM.
- **Keamanan (OWASP):**
  - Wajib gunakan Eloquent ORM / Prepared Statements (dilarang raw SQL concatenation).
  - Escape seluruh output Blade/HTML (`{{ $var }}`) untuk mencegah XSS.
  - Lindungi seluruh route `/admin/*` dengan middleware autentikasi.
  - Validasi upload file bukti pembayaran (hanya izinkan `jpg, jpeg, png, webp`, maks 2MB).
- **Minimalisasi Data:** Jangan meminta alamat rumah, email, atau NIK pembeli. Cukup Nama dan Nomor HP/WA.

## 6. Struktur Tim & Git Workflow
- **Product Owner & UI/UX:** Alima Aprilia (`230511168`)
- **Scrum Master & Backend/DB:** Dzati Baijah (`230511105`)
- **Frontend Developer:** Mufida Rahma (`230511152`)
- **QA & Documentation:** Sabrina Artanti (`230511165`)
- **Aturan Git:** Dilarang *push* langsung ke `main`. Gunakan cabang fitur (`feat/nama-fitur` atau `fix/nama-bug`), buat Pull Request, dan lakukan *code review* minimal oleh 1 anggota tim sebelum *merge*.