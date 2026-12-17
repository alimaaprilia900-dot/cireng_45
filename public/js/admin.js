// State Admin Dasbor
let adminOrders = [];
let adminMenus = [];
let activeOrderFilter = 'active';
let currentTab = 'orders';
let orderPollInterval = null;
let lastPendingCount = 0;
let isAlarmMuted = false;
let targetCancelOrderId = null;

const formatRupiah = (number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(number);
};

// 1. Inisialisasi & Cek Sesi Autentikasi
async function initAdmin() {
  try {
    const authRes = await fetch('/api/auth/me');
    if (!authRes.ok) {
      window.location.href = '/login';
      return;
    }
    const authData = await authRes.json();
    if (authData.user) {
      document.getElementById('adminUserGreeting').innerText = `${authData.user.name} (${authData.user.username})`;
    }

    // Muat data awal
    loadAdminOrders();
    loadAdminMenus();
    loadAdminRecap();

    // Mulai polling real-time setiap 5 detik
    startAdminPolling();
  } catch (err) {
    console.error('Auth verification error:', err);
    window.location.href = '/login';
  }
}

// 2. Polling Real-Time
function startAdminPolling() {
  if (orderPollInterval) clearInterval(orderPollInterval);
  orderPollInterval = setInterval(async () => {
    try {
      const checkRes = await fetch('/api/admin/orders/check-new');
      if (checkRes.ok) {
        const checkData = await checkRes.json();
        const pendingCount = checkData.pendingCount || 0;

        // Update badge pending
        const badge = document.getElementById('badgePendingCount');
        if (pendingCount > 0) {
          badge.classList.remove('hidden');
          badge.innerText = pendingCount;
          document.getElementById('newOrderAlertBanner').classList.remove('hidden');

          // Bunyikan alarm suara jika ada pesanan baru
          if (pendingCount > lastPendingCount && !isAlarmMuted && window.cirengAudio) {
            window.cirengAudio.playNewOrderAlarm();
          }
        } else {
          badge.classList.add('hidden');
          document.getElementById('newOrderAlertBanner').classList.add('hidden');
        }
        lastPendingCount = pendingCount;

        // Jika sedang di tab antrean, perbarui daftar
        if (currentTab === 'orders') {
          loadAdminOrders(false);
        }
      }
    } catch (e) {
      console.warn('Admin polling error:', e);
    }
  }, 5000);
}

// 3. Muat Daftar Antrean Pesanan
async function loadAdminOrders(showLoading = true) {
  const loadingEl = document.getElementById('ordersLoading');
  const container = document.getElementById('ordersContainer');

  if (showLoading) {
    loadingEl.classList.remove('hidden');
  }

  try {
    const res = await fetch(`/api/admin/orders?status=${activeOrderFilter}`);
    const result = await res.json();

    loadingEl.classList.add('hidden');

    if (result.success && Array.isArray(result.data)) {
      adminOrders = result.data;
      renderAdminOrders();
      updateFilterCounts();
    }
  } catch (err) {
    console.error('Load orders error:', err);
    loadingEl.classList.add('hidden');
  }
}

// Update Angka di Tombol Filter
async function updateFilterCounts() {
  try {
    const allRes = await fetch('/api/admin/orders?status=all');
    const allData = await allRes.json();
    if (allData.success && Array.isArray(allData.data)) {
      const all = allData.data;
      document.getElementById('count-active').innerText = all.filter(o => ['pending', 'accepted', 'cooking', 'ready'].includes(o.order_status)).length;
      document.getElementById('count-pending').innerText = all.filter(o => o.order_status === 'pending').length;
      document.getElementById('count-cooking').innerText = all.filter(o => o.order_status === 'cooking').length;
      document.getElementById('count-ready').innerText = all.filter(o => o.order_status === 'ready').length;
      document.getElementById('count-completed').innerText = all.filter(o => o.order_status === 'completed').length;
    }
  } catch (e) {}
}

// Render Kartu-Kartu Pesanan
function renderAdminOrders() {
  const container = document.getElementById('ordersContainer');

  if (adminOrders.length === 0) {
    container.innerHTML = `
      <div class="col-span-full py-12 text-center bg-white rounded-3xl border border-slate-200 p-8 shadow-xs">
        <div class="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-3 text-2xl">
          <i class="fa-solid fa-clipboard-check"></i>
        </div>
        <h3 class="font-extrabold text-base text-slate-700">Tidak Ada Pesanan pada Kategori Ini</h3>
        <p class="text-xs text-slate-400 mt-1">Antrean siap menerima pesanan berikutnya dari pelanggan.</p>
      </div>`;
    return;
  }

  container.innerHTML = adminOrders.map(order => {
    // Badge Status
    let statusBadge = '';
    let actionButtons = '';

    if (order.order_status === 'pending') {
      statusBadge = '<span class="bg-amber-100 text-amber-800 text-[10px] font-black px-2.5 py-1 rounded-full uppercase border border-amber-300">⏳ Menunggu Verifikasi</span>';
      actionButtons = `
        <button onclick="updateOrderStatus(${order.id}, 'accepted')" class="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs py-3 rounded-xl shadow transition flex items-center justify-center">
          <i class="fa-solid fa-check mr-1.5"></i> Terima Pesanan
        </button>
        <button onclick="openCancelModal(${order.id}, '${order.order_code}')" class="px-3 py-3 bg-red-100 hover:bg-red-200 text-red-700 font-bold text-xs rounded-xl transition">
          <i class="fa-solid fa-xmark"></i>
        </button>
      `;
    } else if (order.order_status === 'accepted') {
      statusBadge = '<span class="bg-blue-100 text-blue-800 text-[10px] font-black px-2.5 py-1 rounded-full uppercase border border-blue-300">📋 Diterima & Antre</span>';
      actionButtons = `
        <button onclick="updateOrderStatus(${order.id}, 'cooking')" class="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs py-3 rounded-xl shadow transition flex items-center justify-center">
          <i class="fa-solid fa-fire mr-1.5 text-yellow-300"></i> Mulai Goreng
        </button>
        <button onclick="openCancelModal(${order.id}, '${order.order_code}')" class="px-3 py-3 bg-red-100 hover:bg-red-200 text-red-700 font-bold text-xs rounded-xl transition">
          <i class="fa-solid fa-xmark"></i>
        </button>
      `;
    } else if (order.order_status === 'cooking') {
      statusBadge = '<span class="bg-orange-100 text-orange-800 text-[10px] font-black px-2.5 py-1 rounded-full uppercase border border-orange-300 animate-pulse">🔥 Sedang Digoreng</span>';
      actionButtons = `
        <button onclick="updateOrderStatus(${order.id}, 'ready')" class="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-3 rounded-xl shadow transition flex items-center justify-center">
          <i class="fa-solid fa-bell mr-1.5 text-yellow-300"></i> Tandai Siap Diambil
        </button>
      `;
    } else if (order.order_status === 'ready') {
      statusBadge = '<span class="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2.5 py-1 rounded-full uppercase border border-emerald-300">🎉 Siap Diambil</span>';
      actionButtons = `
        <button onclick="updateOrderStatus(${order.id}, 'completed')" class="flex-1 bg-slate-900 hover:bg-black text-white font-extrabold text-xs py-3 rounded-xl shadow transition flex items-center justify-center">
          <i class="fa-solid fa-circle-check mr-1.5 text-emerald-400"></i> Serahkan & Selesai
        </button>
      `;
    } else if (order.order_status === 'completed') {
      statusBadge = '<span class="bg-slate-100 text-slate-700 text-[10px] font-black px-2.5 py-1 rounded-full uppercase">✅ Selesai</span>';
      actionButtons = `<span class="text-xs font-semibold text-slate-400 italic">Pesanan telah diserahkan</span>`;
    } else if (order.order_status === 'cancelled') {
      statusBadge = '<span class="bg-red-100 text-red-700 text-[10px] font-black px-2.5 py-1 rounded-full uppercase">❌ Dibatalkan</span>';
      actionButtons = `<p class="text-[11px] text-red-600 italic">Alasan: "${order.cancel_reason || 'Dibatalkan'}"</p>`;
    }

    // Payment method & proof badge
    let methodBadge = '<span class="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-100 text-[#1E5631]">QRIS</span>';
    if (order.payment_method === 'transfer') {
      methodBadge = '<span class="text-[10px] font-black px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800">TRANSFER</span>';
    } else if (order.payment_method === 'cod') {
      methodBadge = '<span class="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300">💵 COD (BAYAR DI GERAI)</span>';
    }

    const proofButton = order.payment_method === 'cod'
      ? `<span class="text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">${order.payment_status === 'verified' ? '✅ Lunas Tunai' : 'Bayar saat Ambil'}</span>`
      : order.payment_proof ? `
        <button onclick="openProofModal('${order.payment_proof}')" class="text-[11px] font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg flex items-center transition">
          <i class="fa-solid fa-receipt mr-1"></i> Bukti Bayar
        </button>
      ` : `<span class="text-[11px] text-slate-400">Tanpa Bukti</span>`;

    // WhatsApp clean link
    const cleanPhone = order.customer_phone.replace(/^0/, '62').replace(/[^0-9]/g, '');

    return `
      <div class="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-col justify-between hover:shadow-md transition">
        <div>
          <!-- Header Kartu -->
          <div class="flex items-start justify-between border-b border-slate-100 pb-2.5 mb-2.5">
            <div>
              <span class="text-xs font-black text-slate-900 font-mono tracking-wider">${order.order_code}</span>
              <p class="text-[10px] text-slate-400">${new Date(order.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB</p>
            </div>
            <div>${statusBadge}</div>
          </div>

          <!-- Pelanggan & Kontak -->
          <div class="space-y-1 mb-3">
            <div class="flex items-center justify-between">
              <h4 class="font-extrabold text-sm text-slate-800">${order.customer_name}</h4>
              <a href="https://wa.me/${cleanPhone}" target="_blank" class="text-emerald-600 hover:text-emerald-700 font-bold text-xs flex items-center bg-emerald-50 px-2 py-0.5 rounded-lg">
                <i class="fa-brands fa-whatsapp mr-1 text-sm"></i> ${order.customer_phone}
              </a>
            </div>
            ${order.notes ? `
              <div class="bg-amber-50 border border-amber-100 p-2 rounded-xl text-[11px] text-amber-900 italic">
                <i class="fa-regular fa-comment-dots mr-1 text-orange-500"></i> "${order.notes}"
              </div>
            ` : ''}
          </div>

          <!-- Rincian Item Menu -->
          <div class="bg-slate-50 rounded-xl p-2.5 space-y-1.5 mb-3 border border-slate-100 text-xs">
            ${(order.items || []).map(it => `
              <div class="flex justify-between items-start">
                <div class="flex-1 pr-2">
                  <span class="font-bold text-slate-800">${it.quantity}x ${it.menu_name}</span>
                  ${it.notes ? `<p class="text-[10px] text-slate-500 italic">"${it.notes}"</p>` : ''}
                </div>
                <span class="font-semibold text-slate-600">${formatRupiah(it.subtotal)}</span>
              </div>
            `).join('')}
          </div>

          <!-- Total Nominal & Metode Bayar -->
          <div class="flex items-center justify-between pt-1 pb-3">
            <div>
              <div class="flex items-center space-x-1.5 mb-0.5">
                <p class="text-[10px] text-slate-400 uppercase font-bold">Total</p>
                ${methodBadge}
              </div>
              <p class="text-base font-black text-[#2D6A3E] leading-tight">${formatRupiah(order.total_amount)}</p>
            </div>
            <div>${proofButton}</div>
          </div>
        </div>

        <!-- Tombol Aksi 1-Tap Cepat -->
        <div class="pt-2 border-t border-slate-100 flex space-x-2">
          ${actionButtons}
        </div>
      </div>
    `;
  }).join('');
}

// Filter Status Orders
function filterOrders(status) {
  activeOrderFilter = status;
  document.querySelectorAll('.order-filter-btn').forEach(btn => {
    btn.className = 'order-filter-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200';
  });
  if (event && event.target) {
    event.target.className = 'order-filter-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-[#2D6A3E] text-white';
  }
  loadAdminOrders(true);
}

// 4. Update Status Pesanan (1-Tap Fast Action)
async function updateOrderStatus(orderId, newStatus) {
  try {
    const res = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_status: newStatus })
    });
    const result = await res.json();
    if (result.success) {
      if (window.cirengAudio) window.cirengAudio.playChime();
      loadAdminOrders(false);
      updateFilterCounts();
      loadAdminRecap();
    } else {
      alert(`Gagal mengubah status: ${result.message}`);
    }
  } catch (err) {
    console.error('Update status error:', err);
    alert('Terjadi kesalahan jaringan.');
  }
}

// 5. Pembatalan Pesanan dengan Alasan Jelas (FR-09)
function openCancelModal(orderId, orderCode) {
  targetCancelOrderId = orderId;
  document.getElementById('cancelTargetCode').innerText = orderCode;
  document.getElementById('customCancelReason').value = '';
  document.getElementById('cancelOrderModal').classList.remove('hidden');
}

function closeCancelModal() {
  document.getElementById('cancelOrderModal').classList.add('hidden');
  targetCancelOrderId = null;
}

function setCancelReason(text) {
  document.getElementById('customCancelReason').value = text;
}

async function submitCancelOrder() {
  if (!targetCancelOrderId) return;
  const reason = document.getElementById('customCancelReason').value.trim();
  if (!reason) {
    alert('Wajib mengisi atau memilih alasan pembatalan agar pembeli mendapat kejelasan.');
    return;
  }

  try {
    const res = await fetch(`/api/admin/orders/${targetCancelOrderId}/cancel`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cancel_reason: reason })
    });
    const result = await res.json();
    if (result.success) {
      closeCancelModal();
      loadAdminOrders(false);
      updateFilterCounts();
      loadAdminRecap();
    } else {
      alert(`Gagal membatalkan: ${result.message}`);
    }
  } catch (e) {
    alert('Terjadi kendala jaringan.');
  }
}

// 6. Pratinjau Bukti Bayar
function openProofModal(imgPath) {
  document.getElementById('lightboxImg').src = imgPath;
  document.getElementById('lightboxDownloadBtn').href = imgPath;
  document.getElementById('proofLightboxModal').classList.remove('hidden');
}

function closeProofModal() {
  document.getElementById('proofLightboxModal').classList.add('hidden');
}

// 7. Tab Manajemen Menu & Ketersediaan Stok (FR-07)
async function loadAdminMenus() {
  const container = document.getElementById('adminMenuList');
  try {
    const res = await fetch('/api/menus');
    const result = await res.json();
    if (result.success && Array.isArray(result.data)) {
      adminMenus = result.data;
      renderAdminMenus();
    }
  } catch (e) {
    console.error('Load menus error:', e);
  }
}

function renderAdminMenus() {
  const container = document.getElementById('adminMenuList');
  if (adminMenus.length === 0) {
    container.innerHTML = '<p class="col-span-full text-center text-xs text-slate-400">Belum ada menu terdaftar.</p>';
    return;
  }

  container.innerHTML = adminMenus.map(menu => {
    const isAvail = menu.is_available === 1;
    return `
      <div class="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-col justify-between">
        <div class="flex space-x-3">
          <div class="w-20 h-20 bg-amber-50 rounded-xl overflow-hidden flex-shrink-0 border border-slate-200">
            <img src="${menu.image_path || '/images/cireng-ayam-pedas.svg'}" alt="${menu.name}" class="w-full h-full object-cover">
          </div>
          <div class="flex-1 min-w-0">
            <span class="text-[10px] font-bold text-[#2D6A3E] uppercase tracking-wider">${menu.category}</span>
            <h4 class="font-extrabold text-sm text-slate-800 leading-snug line-clamp-1">${menu.name}</h4>
            <p class="text-xs font-black text-slate-900 mt-1">${formatRupiah(menu.price)}</p>
            <p class="text-[11px] text-slate-400 mt-0.5 line-clamp-2">${menu.description || ''}</p>
          </div>
        </div>

        <!-- Toggle Stok Cepat & Tombol Edit -->
        <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
          <div class="flex items-center space-x-2">
            <button onclick="toggleStockAvailability(${menu.id})" class="px-3 py-1.5 rounded-xl text-xs font-extrabold transition shadow-xs flex items-center ${
              isAvail ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border border-emerald-300' : 'bg-red-100 text-red-700 hover:bg-red-200 border border-red-300'
            }">
              <i class="fa-solid ${isAvail ? 'fa-toggle-on text-emerald-600' : 'fa-toggle-off text-red-600'} text-sm mr-1.5"></i>
              ${isAvail ? 'Stok Tersedia' : 'Stok Habis'}
            </button>
          </div>

          <div class="flex space-x-1">
            <button onclick="openMenuModal(${menu.id})" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition">
              <i class="fa-solid fa-pen-to-square text-xs"></i>
            </button>
            <button onclick="deleteMenu(${menu.id})" class="w-8 h-8 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center transition">
              <i class="fa-solid fa-trash text-xs"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// 1-Tap Toggle Stok
async function toggleStockAvailability(menuId) {
  try {
    const res = await fetch(`/api/menus/${menuId}/toggle-stock`, { method: 'PATCH' });
    const result = await res.json();
    if (result.success) {
      loadAdminMenus();
    } else {
      alert(`Gagal: ${result.message}`);
    }
  } catch (e) {
    alert('Terjadi kendala jaringan.');
  }
}

// Modal Form Menu
function openMenuModal(menuId = null) {
  const modal = document.getElementById('menuFormModal');
  const title = document.getElementById('menuModalTitle');
  const form = document.getElementById('menuForm');

  form.reset();
  document.getElementById('menuFormId').value = '';

  if (menuId) {
    const item = adminMenus.find(m => m.id === menuId);
    if (item) {
      title.innerText = 'Edit Menu Cireng';
      document.getElementById('menuFormId').value = item.id;
      document.getElementById('menuName').value = item.name;
      document.getElementById('menuCat').value = item.category;
      document.getElementById('menuPrice').value = item.price;
      document.getElementById('menuDesc').value = item.description || '';
      document.getElementById('menuAvailable').value = item.is_available;
    }
  } else {
    title.innerText = 'Tambah Menu Cireng Baru';
  }

  modal.classList.remove('hidden');
}

function closeMenuModal() {
  document.getElementById('menuFormModal').classList.add('hidden');
}

async function handleSaveMenu(e) {
  e.preventDefault();
  const menuId = document.getElementById('menuFormId').value;
  const name = document.getElementById('menuName').value.trim();
  const category = document.getElementById('menuCat').value;
  const price = document.getElementById('menuPrice').value;
  const description = document.getElementById('menuDesc').value.trim();
  const is_available = document.getElementById('menuAvailable').value;
  const imageFile = document.getElementById('menuImage').files[0];

  const formData = new FormData();
  formData.append('name', name);
  formData.append('category', category);
  formData.append('price', price);
  formData.append('description', description);
  formData.append('is_available', is_available);
  if (imageFile) {
    formData.append('image', imageFile);
  }

  const url = menuId ? `/api/menus/${menuId}` : '/api/menus';
  const method = menuId ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, { method, body: formData });
    const result = await res.json();
    if (result.success) {
      closeMenuModal();
      loadAdminMenus();
    } else {
      alert(`Gagal menyimpan menu: ${result.message}`);
    }
  } catch (err) {
    alert('Terjadi kesalahan jaringan.');
  }
}

async function deleteMenu(menuId) {
  if (!confirm('Yakin ingin menghapus menu ini dari daftar Cireng 45?')) return;
  try {
    const res = await fetch(`/api/menus/${menuId}`, { method: 'DELETE' });
    const result = await res.json();
    if (result.success) {
      loadAdminMenus();
    } else {
      alert(`Gagal menghapus: ${result.message}`);
    }
  } catch (e) {
    alert('Terjadi kesalahan.');
  }
}

// 8. Tab Rekapitulasi Harian (FR-10)
async function loadAdminRecap() {
  try {
    const res = await fetch('/api/admin/recap');
    const result = await res.json();
    if (result.success && result.data) {
      const d = result.data;
      document.getElementById('recapRevenue').innerText = formatRupiah(d.total_revenue);
      document.getElementById('recapSuccessCount').innerText = d.completed_count;
      document.getElementById('recapActiveCount').innerText = d.active_count;
      document.getElementById('recapCancelledCount').innerText = d.cancelled_count;

      // Best Sellers
      const bestCont = document.getElementById('recapBestSellers');
      if (d.best_sellers && d.best_sellers.length > 0) {
        bestCont.innerHTML = d.best_sellers.map((bs, idx) => `
          <div class="flex items-center justify-between text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <div class="flex items-center space-x-2">
              <span class="w-6 h-6 rounded-full bg-amber-100 text-amber-800 font-black flex items-center justify-center text-[10px]">
                #${idx + 1}
              </span>
              <span class="font-extrabold text-slate-800">${bs.menu_name}</span>
            </div>
            <div class="text-right">
              <span class="font-bold text-[#2D6A3E]">${bs.total_qty} porsi terjual</span>
              <span class="text-[10px] text-slate-400 block">${formatRupiah(bs.total_sales)}</span>
            </div>
          </div>
        `).join('');
      } else {
        bestCont.innerHTML = '<p class="text-xs text-slate-400 py-3 text-center">Belum ada transaksi sukses yang diselesaikan hari ini.</p>';
      }

      // Recent completed table
      const tbody = document.getElementById('recapTableBody');
      if (d.recent_completed && d.recent_completed.length > 0) {
        tbody.innerHTML = d.recent_completed.map(row => `
          <tr class="hover:bg-slate-50">
            <td class="p-3 font-mono font-bold text-slate-900">${row.order_code}</td>
            <td class="p-3 font-semibold text-slate-800">${row.customer_name}</td>
            <td class="p-3 text-slate-500">${row.customer_phone}</td>
            <td class="p-3 font-bold text-emerald-600">${formatRupiah(row.total_amount)}</td>
            <td class="p-3 text-slate-400">${new Date(row.updated_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB</td>
          </tr>
        `).join('');
      } else {
        tbody.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-slate-400">Belum ada data transaksi hari ini.</td></tr>`;
      }
    }
  } catch (e) {
    console.error('Load recap error:', e);
  }
}

// 9. Tab Switching
function switchTab(tabName) {
  currentTab = tabName;
  ['orders', 'menus', 'recap', 'qrstand'].forEach(t => {
    const sec = document.getElementById(`section-${t}`);
    const btn = document.getElementById(`tab-${t}`);
    if (t === tabName) {
      sec.classList.remove('hidden');
      btn.className = 'admin-tab active px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap bg-[#2D6A3E] text-white shadow-sm flex items-center';
    } else {
      sec.classList.add('hidden');
      btn.className = 'admin-tab px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap bg-slate-100 text-slate-700 hover:bg-emerald-50 flex items-center';
    }
  });

  if (tabName === 'orders') loadAdminOrders(false);
  if (tabName === 'menus') loadAdminMenus();
  if (tabName === 'recap') loadAdminRecap();
}

// 10. Alarm Sound Control
function toggleAdminAlarm() {
  if (window.cirengAudio) {
    isAlarmMuted = window.cirengAudio.toggleMute();
    const icon = document.getElementById('alarmIcon');
    const text = document.getElementById('alarmText');

    if (isAlarmMuted) {
      icon.className = 'fa-solid fa-bell-slash mr-1.5 text-slate-300';
      text.innerText = 'Alarm: Mute';
    } else {
      icon.className = 'fa-solid fa-bell mr-1.5 text-yellow-300';
      text.innerText = 'Alarm: Aktif';
      window.cirengAudio.playNewOrderAlarm();
    }
  }
}

// 11. Logout
async function handleLogout() {
  if (!confirm('Apakah Teh Awul / Teh Egi ingin keluar dari Dasbor Kasir?')) return;
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  } catch (e) {
    window.location.href = '/login';
  }
}

document.addEventListener('DOMContentLoaded', initAdmin);

