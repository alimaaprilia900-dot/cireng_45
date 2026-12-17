const http = require('http');
const express = require('express');
const session = require('express-session');
const path = require('path');

const { seedDatabase } = require('../src/models/seed');
const { dbGet, dbRun, pool } = require('../src/config/database');
const authRoutes = require('../src/routes/authRoutes');
const menuRoutes = require('../src/routes/menuRoutes');
const orderRoutes = require('../src/routes/orderRoutes');
const adminRoutes = require('../src/routes/adminRoutes');

// Inisialisasi app test
const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  session({
    secret: 'test-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true }
  })
);

app.use('/api/auth', authRoutes);
app.use('/api/menus', menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

let server;
let port;
let cookieHeader = '';

// Helper HTTP Request
const request = (method, endpoint, body = null, headers = {}) => {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(`http://127.0.0.1:${port}${endpoint}`);
    const reqHeaders = { ...headers };

    if (cookieHeader) {
      reqHeaders['Cookie'] = cookieHeader;
    }

    let payload = null;
    if (body) {
      if (typeof body === 'object') {
        payload = JSON.stringify(body);
        reqHeaders['Content-Type'] = 'application/json';
      } else {
        payload = body;
      }
      reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = http.request(
      parsedUrl,
      {
        method,
        headers: reqHeaders
      },
      (res) => {
        let data = '';
        if (res.headers['set-cookie']) {
          cookieHeader = res.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ');
        }
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          let parsed;
          try {
            parsed = JSON.parse(data);
          } catch (e) {
            parsed = data;
          }
          resolve({ status: res.statusCode, body: parsed, headers: res.headers });
        });
      }
    );

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
};

const runAllTests = async () => {
  console.log('--- MEMULAI PENGUJIAN OTOMATIS SISTEM CIRENG 45 ---\n');
  await seedDatabase();

  server = app.listen(0);
  port = server.address().port;
  console.log(`Server pengujian berjalan di port: ${port}\n`);

  let passedTests = 0;
  let totalTests = 0;

  const assert = (condition, message) => {
    totalTests++;
    if (condition) {
      console.log(`  ✅ [PASS] ${message}`);
      passedTests++;
    } else {
      console.error(`  ❌ [FAIL] ${message}`);
      throw new Error(`Uji gagal: ${message}`);
    }
  };

  try {
    // 1. Pengujian Menu Publik (FR-01)
    console.log('[TEST GROUP 1] Katalog Menu & Harga Resmi Cireng 45 + Teh Sejahtera');
    const menuRes = await request('GET', '/api/menus');
    assert(menuRes.status === 200, 'Endpoint GET /api/menus mengembalikan status 200');
    assert(Array.isArray(menuRes.body.data), 'Data menu berupa array');
    assert(menuRes.body.data.length >= 50, `Minimal ada 50 varian menu Cireng 45 & Teh Sejahtera (Terdapat: ${menuRes.body.data.length})`);

    // Validasi harga spesifik sesuai foto menu gerai
    const esTeh = menuRes.body.data.find(m => m.name.includes('Jasmine Tea'));
    assert(esTeh && esTeh.price === 2500, 'Jasmine Tea (Es Teh Sejahtera) harganya tepat Rp 2.500');

    const keju = menuRes.body.data.find(m => m.name.includes('Keju Lumer'));
    assert(keju && keju.price === 3000, 'Cireng Keju Lumer harganya tepat Rp 3.000');

    const jando = menuRes.body.data.find(m => m.name.includes('Jando Pedas'));
    assert(jando && jando.price === 3000, 'Cireng Jando Pedas harganya tepat Rp 3.000');

    const beefTeriyaki = menuRes.body.data.find(m => m.name === 'Cireng Beef Teriyaki');
    assert(beefTeriyaki && beefTeriyaki.price === 3000, 'Cireng Beef Teriyaki harganya tepat Rp 3.000');

    const beefPedas = menuRes.body.data.find(m => m.name === 'Cireng Beef Pedas');
    assert(beefPedas && beefPedas.price === 3000, 'Cireng Beef Pedas harganya tepat Rp 3.000');

    const ayamPedas = menuRes.body.data.find(m => m.name === 'Cireng Ayam Cabe Merah');
    assert(ayamPedas && ayamPedas.price === 2000, 'Cireng Ayam Cabe Merah harganya Rp 2.000');

    const kuahKeju = menuRes.body.data.find(m => m.name.includes('Kuah Keju'));
    assert(kuahKeju && kuahKeju.category === 'Cireng Kuah', 'Tersedia varian Cireng Kuah Keju Creamy');

    const tjampolay = menuRes.body.data.find(m => m.name === 'Tjampolay Susu');
    assert(tjampolay && tjampolay.price === 8000 && tjampolay.category === 'Milky Series', 'Tersedia Tjampolay Susu Rp 8.000 (Milky Series)');

    const thaiTea = menuRes.body.data.find(m => m.name === 'Thai Tea Cheese');
    assert(thaiTea && thaiTea.price === 10000 && thaiTea.category === 'Thai Tea Series', 'Tersedia Thai Tea Cheese Rp 10.000 (Thai Tea Series)');

    const kopiAren = menuRes.body.data.find(m => m.name === 'Kopi Susu Gula Aren');
    assert(kopiAren && kopiAren.price === 12000 && kopiAren.category === 'Special Series', 'Tersedia Kopi Susu Gula Aren Rp 12.000 (Special Series)');

    // Pastikan tidak ada Cireng Rujak dan Cireng Crispy
    const rujak = menuRes.body.data.find(m => m.name.toLowerCase().includes('rujak'));
    const crispy = menuRes.body.data.find(m => m.name.toLowerCase().includes('crispy'));
    assert(!rujak, 'Menu Cireng Rujak tidak ada di katalog');
    assert(!crispy, 'Menu Cireng Crispy tidak ada di katalog');

    // 2. Pengujian Login Admin (NFR-02)
    console.log('\n[TEST GROUP 2] Autentikasi Admin Kasir');
    const failLogin = await request('POST', '/api/auth/login', { username: 'admin', password: 'wrongpassword' });
    assert(failLogin.status === 401, 'Login dengan password salah ditolak (401)');

    const successLogin = await request('POST', '/api/auth/login', { username: 'admin', password: 'admin123' });
    assert(successLogin.status === 200, 'Login admin dengan kredensial benar berhasil (200)');
    assert(successLogin.body.user.role === 'admin', 'Peran (role) pengguna adalah admin');

    const meRes = await request('GET', '/api/auth/me');
    assert(meRes.status === 200 && meRes.body.user.username === 'admin', 'Sesi login admin tersimpan aktif');

    // 3. Pengujian Toggle Ketersediaan Stok (FR-07)
    console.log('\n[TEST GROUP 3] Toggle Stok Menu Harian');
    const toggleRes = await request('PATCH', `/api/menus/${ayamPedas.id}/toggle-stock`);
    assert(toggleRes.status === 200, 'Toggle stok berhasil (200)');
    assert(toggleRes.body.is_available === 0, 'Menu berhasil diubah menjadi Habis (0)');

    // 4. Pengujian FR-01: Menu Habis Ditolak Saat Dipesan
    console.log('\n[TEST GROUP 4] Validasi Keranjang & Menu Habis');
    const rejectedOrder = await request('POST', '/api/orders', {
      customer_name: 'Budi Mahasiswa',
      customer_phone: '08123456789',
      cart_data: JSON.stringify([{ menu_id: ayamPedas.id, quantity: 2 }])
    });
    assert(rejectedOrder.status === 400, 'Pesanan ditolak jika item menu sedang habis (400)');
    assert(rejectedOrder.body.message.includes('habis'), 'Pesan error menginformasikan menu habis');

    // Kembalikan menu menjadi tersedia (1)
    await request('PATCH', `/api/menus/${ayamPedas.id}/toggle-stock`);

    // 5. Pengujian Pembuatan Pesanan Sukses (FR-02, FR-03, FR-04)
    console.log('\n[TEST GROUP 5] Pembuatan Pesanan & Format Kode CRG-YYYYMMDD-XXX');
    const createRes = await request('POST', '/api/orders', {
      customer_name: 'Sabrina Mahasiswi UMC',
      customer_phone: '088971947908',
      notes: 'Goreng agak garing ya teh',
      cart_data: JSON.stringify([
        { menu_id: ayamPedas.id, quantity: 2, notes: 'Pedas sedang' },
        { menu_id: keju.id, quantity: 1, notes: 'Ekstra keju' },
        { menu_id: esTeh.id, quantity: 2, notes: 'Es dipisah' }
      ])
    });
    assert(createRes.status === 201, 'Pesanan berhasil dibuat (201)');
    const orderCode = createRes.body.order_code;
    assert(/^CRG-\d{8}-\d{3}$/.test(orderCode), `Format kode pesanan sesuai standar: ${orderCode}`);
    // Total: (2 * 2000) + (1 * 3000) + (2 * 2500) = 4000 + 3000 + 5000 = 12000
    assert(createRes.body.total_amount === 12000, `Perhitungan total nominal akurat dari DB: Rp ${createRes.body.total_amount} == Rp 12000`);

    // 6. Pengujian Pelacakan Pesanan Real-time (FR-04, FR-05)
    console.log('\n[TEST GROUP 6] Pelacakan Status Pesanan Customer');
    const trackRes = await request('GET', `/api/orders/track/${orderCode}`);
    assert(trackRes.status === 200, 'Pelacakan status pesanan berhasil (200)');
    assert(trackRes.body.data.order_status === 'pending', 'Status awal pesanan adalah pending');
    assert(trackRes.body.data.customer_name === 'Sabrina Mahasiswi UMC', 'Nama pelanggan tersimpan benar');
    const orderId = trackRes.body.data.id;

    // 7. Pengujian Endpoint Alarm Pesanan Baru (FR-06)
    console.log('\n[TEST GROUP 7] Alarm Pesanan Baru Admin');
    const checkNewRes = await request('GET', '/api/admin/orders/check-new');
    assert(checkNewRes.status === 200, 'Endpoint cek pesanan baru 200');
    assert(checkNewRes.body.pendingCount >= 1, 'Mendeteksi ada pesanan pending untuk memicu audio alarm');

    // 8. Pengujian Alur Status Pesanan (State Machine FR-06)
    console.log('\n[TEST GROUP 8] State Machine (Terima -> Goreng -> Siap Diambil -> Selesai)');
    // A. Terima pesanan (accepted)
    const acceptRes = await request('PATCH', `/api/admin/orders/${orderId}/status`, { order_status: 'accepted' });
    assert(acceptRes.body.data.order_status === 'accepted', 'Status beralih ke accepted');
    assert(acceptRes.body.data.payment_status === 'verified', 'Status pembayaran terverifikasi otomatis');

    // B. Mulai goreng (cooking)
    const cookRes = await request('PATCH', `/api/admin/orders/${orderId}/status`, { order_status: 'cooking' });
    assert(cookRes.body.data.order_status === 'cooking', 'Status beralih ke cooking (sedang digoreng)');

    // C. Siap diambil (ready)
    const readyRes = await request('PATCH', `/api/admin/orders/${orderId}/status`, { order_status: 'ready' });
    assert(readyRes.body.data.order_status === 'ready', 'Status beralih ke ready (siap diambil)');

    // D. Selesai (completed)
    const completeRes = await request('PATCH', `/api/admin/orders/${orderId}/status`, { order_status: 'completed' });
    assert(completeRes.body.data.order_status === 'completed', 'Status beralih ke completed (selesai diserahkan)');

    // 9. Pengujian Pembatalan Pesanan dengan Alasan (FR-09)
    console.log('\n[TEST GROUP 9] Pembatalan Pesanan oleh Penjual dengan Alasan');
    const orderToCancel = await request('POST', '/api/orders', {
      customer_name: 'Pelanggan Batal',
      customer_phone: '088971947908',
      cart_data: JSON.stringify([{ menu_id: jando.id, quantity: 1 }])
    });
    const cancelOrderId = (await request('GET', `/api/orders/track/${orderToCancel.body.order_code}`)).body.data.id;

    const cancelRes = await request('PATCH', `/api/admin/orders/${cancelOrderId}/cancel`, {
      cancel_reason: 'Stok jando habis terpesan di jam sibuk.'
    });
    assert(cancelRes.status === 200, 'Pesanan berhasil dibatalkan (200)');
    const trackedCancelled = await request('GET', `/api/orders/track/${orderToCancel.body.order_code}`);
    assert(trackedCancelled.body.data.order_status === 'cancelled', 'Status pelacakan berubah jadi cancelled');
    assert(trackedCancelled.body.data.cancel_reason === 'Stok jando habis terpesan di jam sibuk.', 'Alasan pembatalan tersimpan dan tampil ke pembeli');

    // 10. Pengujian Metode Pembayaran COD & Transfer (TF)
    console.log('\n[TEST GROUP 10] Metode Pembayaran (COD, Transfer, QRIS)');
    const codOrderRes = await request('POST', '/api/orders', {
      customer_name: 'Pelanggan COD',
      customer_phone: '088971947908',
      payment_method: 'cod',
      cart_data: JSON.stringify([{ menu_id: ayamPedas.id, quantity: 3 }])
    });
    assert(codOrderRes.status === 201, 'Pesanan COD berhasil dibuat (201)');
    assert(codOrderRes.body.payment_method === 'cod', 'Metode pembayaran tersimpan sebagai cod');
    assert(codOrderRes.body.payment_status === 'unpaid', 'Status pembayaran awal COD adalah unpaid (bayar di gerai)');

    const tfOrderRes = await request('POST', '/api/orders', {
      customer_name: 'Pelanggan Transfer',
      customer_phone: '088971947908',
      payment_method: 'transfer',
      cart_data: JSON.stringify([{ menu_id: keju.id, quantity: 2 }])
    });
    assert(tfOrderRes.status === 201, 'Pesanan Transfer (TF) berhasil dibuat (201)');
    assert(tfOrderRes.body.payment_method === 'transfer', 'Metode pembayaran tersimpan sebagai transfer');
    assert(tfOrderRes.body.payment_status === 'pending_verification', 'Status pembayaran awal Transfer adalah pending_verification');

    // 11. Pengujian Rekapitulasi Penjualan Harian (FR-10)
    console.log('\n[TEST GROUP 11] Rekapitulasi Penjualan Harian (Omset & Best Seller)');
    const recapRes = await request('GET', '/api/admin/recap');
    assert(recapRes.status === 200, 'Endpoint rekapitulasi 200');
    assert(recapRes.body.data.completed_count >= 1, 'Menghitung transaksi selesai hari ini');
    assert(recapRes.body.data.total_revenue > 0, 'Menghitung total pendapatan (omset) hari ini');
    assert(Array.isArray(recapRes.body.data.best_sellers), 'Memiliki daftar menu terlaris');

    console.log(`\n======================================================`);
    console.log(`🎉 SEMUA PENGUJIAN LULUS: ${passedTests}/${totalTests} Test Cases (100%)`);
    console.log(`======================================================\n`);
  } catch (err) {
    console.error('Pengujian terhenti karena kesalahan:', err);
    process.exit(1);
  } finally {
    if (server) server.close();
    await pool.end();
    process.exit(0);
  }
};

runAllTests();
