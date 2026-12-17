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

// Inisialisasi: Ambil kode pesanan dari URL atau localStorage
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
    alert('Ketik kode pesanan kamu terlebih dahulu.');
    return;
  }
  currentOrderCode = inputVal.toUpperCase();
  const newUrl = `${window.location.pathname}?code=${encodeURIComponent(currentOrderCode)}`;
  window.history.pushState({ path: newUrl }, '', newUrl);

  fetchOrderStatus(true);
  startPolling();
}

// Polling status setiap 5 detik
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

      // Cek transisi status untuk audio chime / fanfare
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
      showBrowserPush('Cireng Lagi Digoreng Dadakan! 🔥', `Pesanan ${order.order_code} sedang digoreng fresh. Silakan mulai jalan ke gerai.`);
    } else if (newStatus === 'ready') {
      if (window.cirengAudio) window.cirengAudio.playReadyFanfare();
      showBrowserPush('Cireng Siap Diambil! 🎉', `Cireng kamu sudah matang dan siap diambil di gerai Teh Awul & Teh Egi.`);
    } else if (newStatus === 'cancelled') {
      alert(`Pesanan ${order.order_code} dibatalkan: ${order.cancel_reason || 'Bahan baku habis'}`);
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

  // Metode Pembayaran
  const methodMap = {
    qris: 'QRIS Gerai',
    transfer: 'Transfer (TF)',
    cod: 'COD (Bayar di Gerai)'
  };
  const methodEl = document.getElementById('dispPaymentMethod');
  if (methodEl) {
    methodEl.innerText = methodMap[order.payment_method] || 'QRIS Gerai';
  }

  // Status Pembayaran Badge
  const payBadge = document.getElementById('dispPaymentStatus');
  if (order.payment_status === 'verified') {
    payBadge.className = 'font-black text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300';
    payBadge.innerText = 'Lunas Terverifikasi';
  } else if (order.payment_status === 'rejected') {
    payBadge.className = 'font-black text-xs px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-300';
    payBadge.innerText = 'Ditolak / Dibatalkan';
  } else if (order.payment_method === 'cod' || order.payment_status === 'unpaid') {
    payBadge.className = 'font-black text-xs px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-300';
    payBadge.innerText = 'Bayar Tunai saat Ambil';
  } else {
    payBadge.className = 'font-black text-xs px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300';
    payBadge.innerText = 'Menunggu Dicek Kasir';
  }

  // Items List
  const itemsContainer = document.getElementById('dispOrderItems');
  if (order.items && order.items.length > 0) {
    itemsContainer.innerHTML = order.items.map(it => `
      <div class="flex justify-between items-start text-xs bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-100/80">
        <div>
          <span class="font-extrabold text-slate-800">${it.quantity}x ${it.menu_name}</span>
          ${it.notes ? `<p class="text-[10px] text-slate-500 italic">Catatan: "${it.notes}"</p>` : ''}
        </div>
        <span class="font-black text-slate-700">${formatRupiah(it.subtotal)}</span>
      </div>
    `).join('');
  }

  // Render Status Banner & Stepper Progres
  updateTimelineUI(order.order_status, order.cancel_reason, order.payment_method);
}

function updateTimelineUI(status, cancelReason, paymentMethod = 'qris') {
  const banner = document.getElementById('statusBanner');
  const steps = ['pending', 'accepted', 'cooking', 'ready', 'completed'];
  const currentIndex = steps.indexOf(status);

  if (status === 'cancelled') {
    banner.className = 'p-5 rounded-3xl shadow-md text-center bg-gradient-to-r from-red-600 to-rose-700 text-white';
    banner.innerHTML = `
      <i class="fa-solid fa-ban text-3xl mb-1"></i>
      <h3 class="font-black text-base">Pesanan Dibatalkan</h3>
      <p class="text-xs text-red-100 mt-1 font-medium">Alasan: "${cancelReason || 'Dibatalkan oleh kasir'}"</p>
    `;

    steps.forEach(st => {
      const el = document.getElementById(`step-${st}`);
      if (el) el.classList.add('opacity-40');
    });
    return;
  }

  if (status === 'pending') {
    const pendingDesc = paymentMethod === 'cod'
      ? 'Pesanan COD kamu sudah masuk! Teh Awul &amp; Teh Egi segera menerima antreanmu.'
      : 'Teh Awul &amp; Teh Egi sedang memeriksa bukti pembayaran kamu.';
    banner.className = 'p-5 rounded-3xl shadow-md text-center bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white';
    banner.innerHTML = `
      <i class="fa-solid fa-hourglass-half text-3xl mb-1.5 animate-spin"></i>
      <h3 class="font-black text-base">Menunggu Konfirmasi Kasir</h3>
      <p class="text-xs text-amber-100 mt-1 font-medium">${pendingDesc}</p>
    `;
  } else if (status === 'accepted') {
    banner.className = 'p-5 rounded-3xl shadow-md text-center bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white';
    banner.innerHTML = `
      <i class="fa-solid fa-circle-check text-3xl mb-1.5"></i>
      <h3 class="font-black text-base">Pesanan Diterima! Masuk Antrean Wajan</h3>
      <p class="text-xs text-blue-100 mt-1 font-medium">Pembayaran kamu sudah cocok. Adonan cireng lagi disiapkan buat digoreng.</p>
    `;
  } else if (status === 'cooking') {
    banner.className = 'p-5 rounded-3xl shadow-lg text-center bg-gradient-to-r from-orange-600 via-red-600 to-amber-600 text-white animate-sizzle';
    banner.innerHTML = `
      <i class="fa-solid fa-fire text-3xl mb-1.5 text-yellow-300"></i>
      <h3 class="font-black text-lg">Cireng Lagi Digoreng Dadakan! 🔥</h3>
      <p class="text-xs text-orange-100 mt-1 font-medium">Estimasi ±10 menit biar renyah maksimal. Kamu bisa mulai jalan santai ke gerai.</p>
    `;
  } else if (status === 'ready') {
    banner.className = 'p-5 rounded-3xl shadow-xl text-center bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 text-white';
    banner.innerHTML = `
      <i class="fa-solid fa-bell text-3xl mb-1.5 text-yellow-300 animate-bounce"></i>
      <h3 class="font-black text-xl tracking-tight">YUHUU! CIRENG SIAP DIAMBIL! 🎉</h3>
      <p class="text-xs text-emerald-100 mt-1 font-medium">Cireng matang anget siap diserahkan! Tunjukkan kode pesanan ke kasir sekarang ya.</p>
    `;
  } else if (status === 'completed') {
    banner.className = 'p-5 rounded-3xl shadow-md text-center bg-gradient-to-r from-slate-900 to-slate-800 text-white';
    banner.innerHTML = `
      <i class="fa-solid fa-circle-check text-3xl mb-1.5 text-emerald-400"></i>
      <h3 class="font-black text-base">Pesanan Telah Selesai Diserahkan</h3>
      <p class="text-xs text-slate-300 mt-1 font-medium">Selamat menikmati renyahnya Cireng 45! Ditunggu pesanan berikutnya ya.</p>
    `;
  }

  // Update Stepper
  steps.forEach((st, idx) => {
    const stepEl = document.getElementById(`step-${st}`);
    if (!stepEl) return;

    const iconEl = stepEl.querySelector('.step-icon');
    const titleEl = stepEl.querySelector('.step-title');

    if (idx < currentIndex) {
      stepEl.className = 'step-item flex items-start space-x-3 opacity-100';
      iconEl.className = 'step-icon w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold bg-emerald-500 text-white shadow-sm';
      iconEl.innerHTML = '<i class="fa-solid fa-check"></i>';
      titleEl.className = 'step-title text-xs font-bold text-slate-900';
    } else if (idx === currentIndex) {
      stepEl.className = 'step-item flex items-start space-x-3 opacity-100';
      iconEl.className = 'step-icon w-8 h-8 rounded-full flex items-center justify-center text-xs font-black bg-[#2D6A3E] text-white ring-4 ring-emerald-200 shadow-md';
      titleEl.className = 'step-title text-xs font-black text-[#2D6A3E]';
    } else {
      stepEl.className = 'step-item flex items-start space-x-3 opacity-40';
      iconEl.className = 'step-icon w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold bg-slate-100 text-slate-400';
      titleEl.className = 'step-title text-xs font-bold text-slate-500';
    }
  });
}

function requestBrowserNotification() {
  if (!('Notification' in window)) {
    alert('Browser kamu belum mendukung notifikasi push.');
    return;
  }
  Notification.requestPermission().then(permission => {
    if (permission === 'granted') {
      alert('Notifikasi aktif! Kami bakal kasih tau begitu cireng mulai digoreng dan siap diambil.');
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
