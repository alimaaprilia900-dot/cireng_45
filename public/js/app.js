// State Aplikasi Cireng 45
let allMenus = [];
let currentCategory = 'Semua';
let searchKeyword = '';
let selectedPaymentMethod = '';
let cart = {}; // { [menuId]: { menu, quantity, notes } }

const formatRupiah = (number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(number);
};

// 1. Cek Pesanan Aktif di LocalStorage Pembeli
function checkActiveOrderNotice() {
  const lastOrder = localStorage.getItem('cireng45_last_order');
  const noticeEl = document.getElementById('activeOrderNotice');
  if (lastOrder && noticeEl) {
    document.getElementById('noticeOrderCode').innerText = lastOrder;
    document.getElementById('noticeTrackLink').href = `/track?code=${encodeURIComponent(lastOrder)}`;
    noticeEl.classList.remove('hidden');
  }
}

// 2. Memuat Menu dari MySQL Server
async function loadMenus() {
  const loadingEl = document.getElementById('loadingMenu');
  const gridEl = document.getElementById('menuGrid');

  try {
    const res = await fetch('/api/menus');
    const result = await res.json();

    if (result.success && Array.isArray(result.data)) {
      allMenus = result.data;
      renderMenus();
    } else {
      loadingEl.innerHTML = `<p class="text-xs text-red-500 font-bold">Gagal memuat menu: ${result.message || 'Kesalahan data'}</p>`;
    }
  } catch (err) {
    console.error('Fetch menu error:', err);
    loadingEl.innerHTML = `
      <div class="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-center max-w-sm mx-auto">
        <p class="text-xs text-[#1E5631] font-bold mb-2">Gagal terhubung ke database Cireng 45.</p>
        <button onclick="loadMenus()" class="text-xs bg-[#2D6A3E] hover:bg-[#1E5631] text-white font-bold px-4 py-2 rounded-xl shadow">Coba Lagi</button>
      </div>`;
  }
}

// 3. Render Kartu Menu dengan Desain Hangat & Menggugah Selera
function renderMenus() {
  const loadingEl = document.getElementById('loadingMenu');
  const gridEl = document.getElementById('menuGrid');

  loadingEl.classList.add('hidden');
  gridEl.classList.remove('hidden');

  const filtered = allMenus.filter(m => {
    const matchCat = currentCategory === 'Semua' || m.category === currentCategory;
    const kw = searchKeyword.toLowerCase();
    const matchSearch = !kw || m.name.toLowerCase().includes(kw) || (m.description || '').toLowerCase().includes(kw) || m.category.toLowerCase().includes(kw);
    return matchCat && matchSearch;
  });

  if (filtered.length === 0) {
    gridEl.innerHTML = `
      <div class="col-span-full py-12 text-center text-slate-400">
        <div class="w-16 h-16 bg-emerald-100 text-[#2D6A3E] rounded-full flex items-center justify-center mx-auto mb-2 text-2xl">
          <i class="fa-solid fa-utensils"></i>
        </div>
        <p class="text-xs font-bold text-slate-600">Tidak ada menu yang cocok.</p>
      </div>`;
    return;
  }

  gridEl.innerHTML = filtered.map(menu => {
    const isAvail = menu.is_available === 1;
    const inCart = cart[menu.id] ? cart[menu.id].quantity : 0;

    // Custom Tag Badge
    let customTag = '';
    if (menu.name.includes('Ayam Cabe Merah')) {
      customTag = '<span class="bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs">🔥 Favorit Juara</span>';
    } else if (menu.name.includes('Keju Lumer')) {
      customTag = '<span class="bg-amber-500 text-amber-950 text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs">🧀 Keju Lumer</span>';
    } else if (menu.name.includes('Jando Pedas')) {
      customTag = '<span class="bg-amber-800 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs">🥩 Jando Gurih</span>';
    } else if (menu.name.includes('Beef')) {
      customTag = '<span class="bg-rose-800 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs">🥩 Beef Spesial</span>';
    } else if (menu.name.includes('Kuah Keju')) {
      customTag = '<span class="bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs">✨ Free Topping</span>';
    } else if (menu.name.includes('Jasmine Tea')) {
      customTag = '<span class="bg-emerald-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs">🧊 Cuma 2,5 Ribu</span>';
    } else if (menu.name.includes('Tjampolay')) {
      customTag = '<span class="bg-pink-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs">🍧 Khas Cirebon</span>';
    } else if (menu.category === 'Thai Tea Series' || menu.category === 'Milky Series' || menu.category === 'Special Series') {
      customTag = `<span class="bg-teal-700 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs">${menu.category}</span>`;
    }

    const prepText = ['Cireng Isi', 'Cireng Kuah'].includes(menu.category)
      ? 'Goreng dadakan • Free bumbu tabur/chili oil'
      : 'Teh Sejahtera • Segar dingin';

    return `
      <div class="card-glass rounded-3xl p-4 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col justify-between group ${!isAvail ? 'opacity-65 bg-slate-100/80' : ''}">
        <div>
          <div class="flex space-x-3.5">
            <!-- Gambar Produk -->
            <div class="relative w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 bg-gradient-to-br from-emerald-50 to-lime-100 rounded-2xl overflow-hidden border border-emerald-200/80 flex items-center justify-center p-1">
              <img src="${menu.image_path || '/images/cireng-ayam-pedas.svg'}" alt="${menu.name}" class="w-full h-full object-cover rounded-xl group-hover:scale-105 transition duration-300">
              <!-- Badge Ketersediaan -->
              <span class="absolute top-1.5 left-1.5 text-[10px] font-black px-2 py-0.5 rounded-full shadow-sm ${
                isAvail ? 'bg-[#2D6A3E] text-white' : 'bg-red-600 text-white'
              }">
                ${isAvail ? 'Tersedia' : 'Habis'}
              </span>
            </div>

            <!-- Rincian Produk -->
            <div class="flex-1 min-w-0">
              <div class="mb-1 flex items-center gap-1.5 flex-wrap">
                ${customTag}
              </div>
              <h3 class="font-extrabold text-sm sm:text-base text-slate-900 leading-snug line-clamp-2">${menu.name}</h3>
              <p class="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed font-medium">${menu.description || ''}</p>
              <p class="text-sm sm:text-base font-black text-[#2D6A3E] mt-2 tracking-tight">${formatRupiah(menu.price)}</p>
            </div>
          </div>
        </div>

        <!-- Tombol Tambah ke Keranjang -->
        <div class="mt-3 pt-3 border-t border-emerald-100/80 flex items-center justify-between">
          <span class="text-[11px] font-bold text-[#1E5631]/70 flex items-center">
            <i class="fa-solid ${['Cireng Isi', 'Cireng Kuah'].includes(menu.category) ? 'fa-fire-burner' : 'fa-mug-hot'} mr-1 text-[#4E9F3D]"></i>
            ${isAvail ? prepText : 'Stok habis hari ini'}
          </span>

          ${!isAvail ? `
            <button disabled class="text-xs font-bold px-4 py-2 bg-slate-200 text-slate-400 rounded-xl cursor-not-allowed">
              Habis
            </button>
          ` : inCart > 0 ? `
            <div class="flex items-center space-x-2 bg-emerald-100/70 border border-emerald-300 rounded-xl p-1 shadow-xs">
              <button onclick="decrementItem(${menu.id})" class="w-7 h-7 bg-white text-[#2D6A3E] font-black rounded-lg shadow-xs flex items-center justify-center active:scale-95">
                <i class="fa-solid fa-minus text-xs"></i>
              </button>
              <span class="text-xs font-black text-[#1E5631] w-5 text-center">${inCart}</span>
              <button onclick="incrementItem(${menu.id})" class="w-7 h-7 bg-[#2D6A3E] text-white font-black rounded-lg shadow-xs flex items-center justify-center active:scale-95">
                <i class="fa-solid fa-plus text-xs"></i>
              </button>
            </div>
          ` : `
            <button onclick="addToCart(${menu.id})" class="text-xs font-black px-4 py-2 bg-gradient-to-r from-[#2D6A3E] to-[#4E9F3D] hover:from-[#1E5631] hover:to-[#3A8247] active:scale-95 text-white rounded-xl shadow-md transition flex items-center">
              <i class="fa-solid fa-plus mr-1.5"></i> Pesan
            </button>
          `}
        </div>
      </div>
    `;
  }).join('');
}

// 4. Filter Kategori & Pencarian
function handleSearchMenu(val) {
  searchKeyword = val || '';
  renderMenus();
}

function filterCategory(cat) {
  currentCategory = cat;
  document.querySelectorAll('#categoryTabs .cat-pill').forEach(btn => {
    const labelMap = {
      'Semua': 'Semua Menu',
      'Cireng Isi': 'Cireng Prasmanan',
      'Cireng Kuah': 'Cireng Kuah',
      'Tea Series': 'Tea Series',
      'Milky Series': 'Milky Series',
      'Thai Tea Series': 'Thai Tea Series',
      'Special Series': 'Special Series'
    };
    const matchText = labelMap[cat] || cat;
    if (btn.innerText.includes(matchText)) {
      btn.className = 'cat-pill active px-4 py-2 rounded-2xl text-xs font-black whitespace-nowrap transition shadow-sm bg-[#2D6A3E] text-white border border-[#2D6A3E]';
    } else {
      btn.className = 'cat-pill px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition shadow-xs bg-white text-slate-700 hover:bg-emerald-50 border border-emerald-200';
    }
  });
  renderMenus();
}

// 5. Operasi Keranjang Belanja
function addToCart(menuId) {
  const menu = allMenus.find(m => m.id === menuId);
  if (!menu || menu.is_available !== 1) return;

  if (cart[menuId]) {
    cart[menuId].quantity += 1;
  } else {
    cart[menuId] = {
      menu,
      quantity: 1,
      notes: ''
    };
  }

  updateCartUI();
  renderMenus();
}

function incrementItem(menuId) {
  if (cart[menuId]) {
    cart[menuId].quantity += 1;
    updateCartUI();
    renderMenus();
  }
}

function decrementItem(menuId) {
  if (cart[menuId]) {
    cart[menuId].quantity -= 1;
    if (cart[menuId].quantity <= 0) {
      delete cart[menuId];
    }
    updateCartUI();
    renderMenus();
  }
}

function updateItemNotes(menuId, text) {
  if (cart[menuId]) {
    cart[menuId].notes = text;
  }
}

function updateCartUI() {
  const items = Object.values(cart);
  const totalQty = items.reduce((acc, it) => acc + it.quantity, 0);
  const totalPrice = items.reduce((acc, it) => acc + (it.menu.price * it.quantity), 0);

  const floatingBar = document.getElementById('floatingCart');
  const qtyBadge = document.getElementById('cartTotalQty');
  const priceDisplay = document.getElementById('cartTotalPrice');

  if (totalQty > 0) {
    floatingBar.classList.remove('translate-y-full');
    qtyBadge.innerText = totalQty;
    priceDisplay.innerText = formatRupiah(totalPrice);
  } else {
    floatingBar.classList.add('translate-y-full');
  }
}

// 6. Modal Checkout
function openCheckoutModal() {
  const modal = document.getElementById('checkoutModal');
  const listEl = document.getElementById('checkoutItemList');
  const items = Object.values(cart);

  if (items.length === 0) return;

  const totalPrice = items.reduce((acc, it) => acc + (it.menu.price * it.quantity), 0);

  listEl.innerHTML = items.map(it => `
    <div class="p-2.5 bg-white rounded-xl border border-emerald-100 space-y-2 shadow-xs">
      <div class="flex items-center justify-between">
        <div class="flex-1 pr-2">
          <p class="text-xs font-bold text-slate-800">${it.menu.name}</p>
          <p class="text-[11px] font-semibold text-[#2D6A3E]">${formatRupiah(it.menu.price)} × ${it.quantity} = ${formatRupiah(it.menu.price * it.quantity)}</p>
        </div>
        <div class="flex items-center space-x-1.5 bg-emerald-50 border border-emerald-200 rounded-lg p-1">
          <button onclick="decrementItem(${it.menu.id}); openCheckoutModal();" class="w-6 h-6 bg-white text-slate-600 rounded flex items-center justify-center shadow-xs">
            <i class="fa-solid fa-minus text-[10px]"></i>
          </button>
          <span class="text-xs font-bold text-slate-800 w-4 text-center">${it.quantity}</span>
          <button onclick="incrementItem(${it.menu.id}); openCheckoutModal();" class="w-6 h-6 bg-[#2D6A3E] text-white rounded flex items-center justify-center shadow-xs">
            <i class="fa-solid fa-plus text-[10px]"></i>
          </button>
        </div>
      </div>
      <input type="text" value="${it.notes || ''}" onchange="updateItemNotes(${it.menu.id}, this.value)" placeholder="Catatan (cth: bumbu dipisah / sedang)" class="w-full text-[11px] px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#2D6A3E]">
    </div>
  `).join('');

  document.getElementById('qrisTotalDisplay').innerText = formatRupiah(totalPrice);
  const tfTotalEl = document.getElementById('tfTotalDisplay');
  const codTotalEl = document.getElementById('codTotalDisplay');
  if (tfTotalEl) tfTotalEl.innerText = formatRupiah(totalPrice);
  if (codTotalEl) codTotalEl.innerText = formatRupiah(totalPrice);
  document.getElementById('modalFooterTotal').innerText = formatRupiah(totalPrice);

  selectPaymentMethod(selectedPaymentMethod);
  modal.classList.remove('hidden');
}

function selectPaymentMethod(method) {
  selectedPaymentMethod = method || '';
  const methods = ['qris', 'transfer', 'cod'];
  methods.forEach(m => {
    const btn = document.getElementById(`pay-btn-${m}`);
    if (!btn) return;
    const radio = btn.querySelector('.pay-radio');
    if (m === selectedPaymentMethod) {
      btn.className = 'pay-method-btn w-full p-3 rounded-xl border-2 border-[#2D6A3E] bg-emerald-50/90 text-left transition flex items-center justify-between shadow-sm';
      if (radio) {
        radio.className = 'pay-radio w-5 h-5 rounded-full border-2 border-[#2D6A3E] bg-[#2D6A3E] flex items-center justify-center';
        radio.innerHTML = '<span class="w-2 h-2 rounded-full bg-white"></span>';
      }
    } else {
      btn.className = 'pay-method-btn w-full p-3 rounded-xl border-2 border-emerald-200 bg-white hover:bg-emerald-50 text-left transition flex items-center justify-between';
      if (radio) {
        radio.className = 'pay-radio w-5 h-5 rounded-full border-2 border-slate-300 flex items-center justify-center';
        radio.innerHTML = '';
      }
    }
  });

  const placeholderEl = document.getElementById('payPanelPlaceholder');
  if (placeholderEl) {
    placeholderEl.classList.toggle('hidden', !!selectedPaymentMethod);
  }
  document.getElementById('payPanelQris').classList.toggle('hidden', selectedPaymentMethod !== 'qris');
  document.getElementById('payPanelTransfer').classList.toggle('hidden', selectedPaymentMethod !== 'transfer');
  document.getElementById('payPanelCod').classList.toggle('hidden', selectedPaymentMethod !== 'cod');
  document.getElementById('proofUploadSection').classList.toggle('hidden', selectedPaymentMethod !== 'qris' && selectedPaymentMethod !== 'transfer');

  const proofLabel = document.getElementById('proofUploadLabel');
  if (proofLabel) {
    proofLabel.innerText = selectedPaymentMethod === 'transfer' ? 'Unggah Bukti Transfer (TF)' : 'Unggah Bukti Pembayaran QRIS';
  }
}

function closeCheckoutModal() {
  document.getElementById('checkoutModal').classList.add('hidden');
}

// Pratinjau Bukti Pembayaran
document.addEventListener('DOMContentLoaded', () => {
  const proofInput = document.getElementById('proofFile');
  if (proofInput) {
    proofInput.addEventListener('change', function(e) {
      const file = e.target.files[0];
      const previewCont = document.getElementById('proofPreviewContainer');
      const previewImg = document.getElementById('proofPreview');

      if (file) {
        if (file.size > 2 * 1024 * 1024) {
          alert('Ukuran berkas melebihi 2MB. Silakan pilih foto dengan resolusi lebih kecil.');
          this.value = '';
          previewCont.classList.add('hidden');
          return;
        }
        const reader = new FileReader();
        reader.onload = function(evt) {
          previewImg.src = evt.target.result;
          previewCont.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
      } else {
        previewCont.classList.add('hidden');
      }
    });
  }

  checkActiveOrderNotice();
  loadMenus();
});

// 7. Kirim Pesanan (Simpan ke MySQL & Arahkan ke Pelacak)
async function submitOrder() {
  const custName = document.getElementById('custName').value.trim();
  const custPhone = document.getElementById('custPhone').value.trim();
  const custNotes = document.getElementById('custNotes').value.trim();
  const proofFile = document.getElementById('proofFile').files[0];
  const submitBtn = document.getElementById('submitOrderBtn');

  if (!custName) {
    alert('Silakan tulis Nama Pemesan untuk identifikasi antrean cireng kamu.');
    document.getElementById('custName').focus();
    return;
  }

  if (!custPhone) {
    alert('Silakan tulis Nomor WhatsApp/HP untuk konfirmasi antrean.');
    document.getElementById('custPhone').focus();
    return;
  }

  if (!selectedPaymentMethod) {
    alert('Silakan pilih metode pembayaran terlebih dahulu (QRIS, Transfer, atau COD).');
    document.getElementById('paymentMethodSelector').scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  const items = Object.values(cart);
  if (items.length === 0) {
    alert('Keranjang belanja kosong.');
    return;
  }

  const cartPayload = items.map(it => ({
    menu_id: it.menu.id,
    quantity: it.quantity,
    notes: it.notes
  }));

  const formData = new FormData();
  formData.append('customer_name', custName);
  formData.append('customer_phone', custPhone);
  formData.append('notes', custNotes);
  formData.append('payment_method', selectedPaymentMethod);
  formData.append('cart_data', JSON.stringify(cartPayload));

  if (selectedPaymentMethod !== 'cod' && proofFile) {
    formData.append('payment_proof', proofFile);
  }

  try {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i> Mengirim pesanan...';

    const res = await fetch('/api/orders', {
      method: 'POST',
      body: formData
    });

    const result = await res.json();

    if (result.success) {
      if (window.cirengAudio) {
        window.cirengAudio.playChime();
      }

      // Simpan kode pesanan di localStorage pembeli
      localStorage.setItem('cireng45_last_order', result.order_code);

      // Bersihkan keranjang
      cart = {};
      updateCartUI();

      // Alihkan langsung ke halaman pelacakan
      window.location.href = `/track?code=${encodeURIComponent(result.order_code)}`;
    } else {
      alert(`Pemesanan gagal: ${result.message}`);
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane mr-2"></i> Kirim Pesanan Sekarang';
    }
  } catch (err) {
    console.error('Submit order error:', err);
    alert('Terjadi kendala jaringan saat mengirim pesanan.');
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane mr-2"></i> Kirim Pesanan Sekarang';
  }
}
