// State Pelacak Pesanan
let currentOrderCode = '';
let lastKnownStatus = '';
let pollingTimer = null;

const formatRupiah = (number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(number);
};

// Ambil kode pesanan dari URL query atau localStorage
function initTracker() {
  const params = new URLSearchParams(window.location.search);
  const codeParam = params.get('code');

  if (codeParam) {
    currentOrderCode = codeParam.toUpperCase().trim();
  } else {
    const savedCode = localStorage.getItem('cireng45_last_order');
    if (savedCode) {
      currentOrderCode = savedCode;
    }
  }

  if (currentOrderCode) {
    document.getElementById('orderCodeInput').value = currentOrderCode;
    fetchOrderStatus(true);
    startPolling();
  } else {
    document.getElementById('trackingLoading').classList.add('hidden');
    document.getElementById('trackingNotFound').classList.remove('hidden');
  }
}

function searchOrderByInput() {
  const inputVal = document.getElementById('orderCodeInput').value.trim();
  if (!inputVal) {
    alert('Silakan ketikkan kode pesanan Anda.');
    return;
  }
  currentOrderCode = inputVal.toUpperCase();
  const newUrl = `${window.location.pathname}?code=${encodeURIComponent(currentOrderCode)}`;
  window.history.pushState({ path: newUrl }, '', newUrl);

  fetchOrderStatus(true);
  startPolling();
}

// Polling setiap 5 detik
function startPolling() {
  if (pollingTimer) clearInterval(pollingTimer);
  pollingTimer = setInterval(() => {
    if (currentOrderCode) {
      fetchOrderStatus(false);
    }
  }, 5000);
}

async function fetchOrderStatus(isInitial = false) {
  if (!currentOrderCode) return;

  if (isInitial) {
    document.getElementById('trackingLoading').classList.remove('hidden');
    document.getElementById('trackingNotFound').classList.add('hidden');
    document.getElementById('trackingContent').classList.add('hidden');
  }

  try {
    const res = await fetch(`/api/orders/track/${encodeURIComponent(currentOrderCode)}`);
    const result = await res.json();

    document.getElementById('trackingLoading').classList.add('hidden');

    if (result.success && result.data) {
      document.getElementById('trackingNotFound').classList.add('hidden');
      document.getElementById('trackingContent').classList.remove('hidden');
      renderOrderDetails(result.data);

      // Cek transisi status untuk memicu audio & notifikasi
      handleStatusTransition(result.data.order_status, result.data);
    } else {
      document.getElementById('trackingNotFound').classList.remove('hidden');
      document.getElementById('trackingContent').classList.add('hidden');
    }
  } catch (err) {
    console.error('Track polling error:', err);
  }
}

// Tangani bunyi audio & notifikasi browser saat status berubah
function handleStatusTransition(newStatus, order) {
  if (lastKnownStatus && lastKnownStatus !== newStatus) {
    if (newStatus === 'cooking') {
      if (window.cirengAudio) window.cirengAudio.playChime();
      showBrowserPush('Cireng Sedang Digoreng! 🔥', `Pesanan ${order.order_code} sedang digoreng fresh. Silakan bersiap ke gerai.`);
    } else if (newStatus === 'ready') {
      if (window.cirengAudio) window.cirengAudio.playReadyFanfare();
      showBrowserPush('Pesanan SIAP DIAMBIL! 🎉', `Cireng Anda sudah matang dan siap diambil di gerai!`);
    } else if (newStatus === 'cancelled') {
      alert(`Pesanan ${order.order_code} dibatalkan oleh kasir gerai. Alasan: ${order.cancel_reason || 'Bahan baku habis'}`);
    }
  }
  lastKnownStatus = newStatus;
}

// Render data order ke UI
function renderOrderDetails(order) {
  document.getElementById('dispOrderCode').innerText = order.order_code;
  document.getElementById('dispCustName').innerText = order.customer_name;
  document.getElementById('dispCustPhone').innerText = order.customer_phone;
  document.getElementById('dispTotalAmount').innerText = formatRupiah(order.total_amount);

  // Catatan
  if (order.notes) {
    document.getElementById('dispNotesRow').classList.remove('hidden');
    document.getElementById('dispCustNotes').innerText = order.notes;
  } else {
    document.getElementById('dispNotesRow').classList.add('hidden');
  }

  // Status Pembayaran Badge
  const payBadge = document.getElementById('dispPaymentStatus');
  if (order.payment_status === 'verified') {
    payBadge.className = 'font-extrabold text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700';
    payBadge.innerText = 'Sudah Terverifikasi';
  } else if (order.payment_status === 'rejected') {
    payBadge.className = 'font-extrabold text-xs px-2.5 py-0.5 rounded-full bg-red-100 text-red-700';
    payBadge.innerText = 'Bukti Ditolak';
  } else {
    payBadge.className = 'font-extrabold text-xs px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700';
    payBadge.innerText = 'Menunggu Verifikasi Kasir';
  }

  // Items List
  const itemsContainer = document.getElementById('dispOrderItems');
  if (order.items && order.items.length > 0) {
    itemsContainer.innerHTML = order.items.map(it => `
      <div class="flex justify-between items-start text-xs bg-slate-50 p-2 rounded-xl">
        <div>
          <span class="font-bold text-slate-800">${it.quantity}x ${it.menu_name}</span>
          ${it.notes ? `<p class="text-[10px] text-slate-500 italic">"${it.notes}"</p>` : ''}
        </div>
        <span class="font-bold text-slate-700">${formatRupiah(it.subtotal)}</span>
      </div>
    `).join('');
  }

  // Render Status Banner & Stepper Progres
  updateTimelineUI(order.order_status, order.cancel_reason);
}

function updateTimelineUI(status, cancelReason) {
  const banner = document.getElementById('statusBanner');
  const steps = ['pending', 'accepted', 'cooking', 'ready', 'completed'];
  const currentIndex = steps.indexOf(status);

  if (status === 'cancelled') {
    banner.className = 'p-4 rounded-2xl shadow-sm text-center bg-red-500 text-white';
    banner.innerHTML = `
      <i class="fa-solid fa-ban text-2xl mb-1"></i>
      <h3 class="font-extrabold text-base">Pesanan Dibatalkan</h3>
      <p class="text-xs text-red-100 mt-1">Alasan: "${cancelReason || 'Konfirmasi dibatalkan oleh kasir'}"</p>
    `;

    // Reset stepper icons
    steps.forEach(st => {
      const el = document.getElementById(`step-${st}`);
      if (el) el.classList.add('opacity-40');
    });
    return;
  }

  // Konfigurasi Banner Berdasarkan Status
  if (status === 'pending') {
    banner.className = 'p-4 rounded-2xl shadow-sm text-center bg-amber-500 text-white';
    banner.innerHTML = `
      <i class="fa-solid fa-hourglass-half text-2xl mb-1"></i>
      <h3 class="font-extrabold text-base">Menunggu Verifikasi Pembayaran</h3>
      <p class="text-xs text-amber-100 mt-1">Teh Awul / Teh Egi sedang memeriksa bukti pembayaran QRIS Anda.</p>
    `;
  } else if (status === 'accepted') {
    banner.className = 'p-4 rounded-2xl shadow-sm text-center bg-blue-600 text-white';
    banner.innerHTML = `
      <i class="fa-solid fa-circle-check text-2xl mb-1"></i>
      <h3 class="font-extrabold text-base">Pesanan Diterima &amp; Antre</h3>
      <p class="text-xs text-blue-100 mt-1">Pesanan Anda masuk ke antrean masak. Cireng akan segera digoreng.</p>
    `;
  } else if (status === 'cooking') {
    banner.className = 'p-4 rounded-2xl shadow-sm text-center bg-orange-600 text-white pulse-alert';
    banner.innerHTML = `
      <i class="fa-solid fa-fire text-2xl mb-1 text-yellow-300"></i>
      <h3 class="font-extrabold text-base">Cireng Sedang Digoreng Dadakan!</h3>
      <p class="text-xs text-orange-100 mt-1">Estimasi ±10 menit. Silakan berjalan menuju gerai Cireng 45 Watubelah.</p>
    `;
  } else if (status === 'ready') {
    banner.className = 'p-4 rounded-2xl shadow-lg text-center bg-emerald-600 text-white pulse-alert';
    banner.innerHTML = `
      <i class="fa-solid fa-bell text-2xl mb-1 text-yellow-300 animate-bounce"></i>
      <h3 class="font-extrabold text-lg">PESANAN SIAP DIAMBIL! 🎉</h3>
      <p class="text-xs text-emerald-100 mt-1">Cireng matang hangat siap diserahkan. Tunjukkan kode ke kasir sekarang!</p>
    `;
  } else if (status === 'completed') {
    banner.className = 'p-4 rounded-2xl shadow-sm text-center bg-slate-800 text-white';
    banner.innerHTML = `
      <i class="fa-solid fa-circle-check text-2xl mb-1 text-emerald-400"></i>
      <h3 class="font-extrabold text-base">Pesanan Telah Selesai</h3>
      <p class="text-xs text-slate-300 mt-1">Terima kasih telah memesan di UMKM Cireng 45 Watubelah!</p>
    `;
  }

  // Update Visual Stepper
  steps.forEach((st, idx) => {
    const stepEl = document.getElementById(`step-${st}`);
    if (!stepEl) return;

    const iconEl = stepEl.querySelector('.step-icon');
    const titleEl = stepEl.querySelector('.step-title');

    if (idx < currentIndex) {
      // Step lewat (Selesai)
      stepEl.className = 'step-item flex items-start space-x-3 opacity-100';
      iconEl.className = 'step-icon w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold bg-emerald-500 text-white shadow-sm';
      iconEl.innerHTML = '<i class="fa-solid fa-check"></i>';
      titleEl.className = 'step-title text-xs font-bold text-slate-900';
    } else if (idx === currentIndex) {
      // Step aktif saat ini
      stepEl.className = 'step-item flex items-start space-x-3 opacity-100';
      iconEl.className = 'step-icon w-8 h-8 rounded-full flex items-center justify-center text-xs font-black bg-orange-600 text-white ring-4 ring-orange-200 shadow-md';
      titleEl.className = 'step-title text-xs font-extrabold text-orange-600';
    } else {
      // Step belum tercapai
      stepEl.className = 'step-item flex items-start space-x-3 opacity-40';
      iconEl.className = 'step-icon w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold bg-slate-100 text-slate-400';
      titleEl.className = 'step-title text-xs font-bold text-slate-500';
    }
  });
}

// Request Browser Web Push Notification
function requestBrowserNotification() {
  if (!('Notification' in window)) {
    alert('Browser Anda tidak mendukung notifikasi push.');
    return;
  }
  Notification.requestPermission().then(permission => {
    if (permission === 'granted') {
      alert('Notifikasi aktif! Kami akan memberi tahu Anda ketika cireng sedang digoreng dan siap diambil.');
    }
  });
}

function showBrowserPush(title, body) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, {
      body,
      icon: '/images/logo.svg'
    });
  }
}

function toggleAudio() {
  if (window.cirengAudio) {
    const isMuted = window.cirengAudio.toggleMute();
    const icon = document.getElementById('audioIcon');
    if (isMuted) {
      icon.className = 'fa-solid fa-volume-xmark mr-1';
    } else {
      icon.className = 'fa-solid fa-volume-high mr-1';
      window.cirengAudio.playChime();
    }
  }
}

document.addEventListener('DOMContentLoaded', initTracker);

