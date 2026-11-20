// State Aplikasi
let allMenus = [];
let currentCategory = 'Semua';
let cart = {}; // { [menuId]: { menu, quantity, notes } }

const formatRupiah = (number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(number);
};

// 1. Memuat Menu dari Server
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
      loadingEl.innerHTML = `<p class="text-sm text-red-500 font-semibold">Gagal memuat menu: ${result.message || 'Kesalahan data'}</p>`;
    }
  } catch (err) {
    console.error('Fetch menu error:', err);
    loadingEl.innerHTML = `
      <div class="p-4 bg-red-50 border border-red-200 rounded-2xl text-center">
        <p class="text-sm text-red-600 font-semibold mb-2">Gagal terhubung ke server gerai.</p>
        <button onclick="loadMenus()" class="text-xs bg-red-600 text-white font-bold px-4 py-2 rounded-xl">Coba Lagi</button>
      </div>`;
  }
}

// 2. Render Kartu Menu
function renderMenus() {
  const loadingEl = document.getElementById('loadingMenu');
  const gridEl = document.getElementById('menuGrid');

  loadingEl.classList.add('hidden');
  gridEl.classList.remove('hidden');

  const filtered = currentCategory === 'Semua' 
    ? allMenus 
    : allMenus.filter(m => m.category === currentCategory);

  if (filtered.length === 0) {
    gridEl.innerHTML = `
      <div class="col-span-full py-10 text-center text-slate-400">
        <i class="fa-solid fa-utensils text-3xl mb-2 text-slate-300"></i>
        <p class="text-sm font-medium">Belum ada menu di kategori ini.</p>
      </div>`;
    return;
  }

  gridEl.innerHTML = filtered.map(menu => {
    const isAvail = menu.is_available === 1;
    const inCart = cart[menu.id] ? cart[menu.id].quantity : 0;

    return `
      <div class="bg-white rounded-2xl p-4 shadow-sm border border-amber-100/80 flex flex-col justify-between transition hover:shadow-md ${!isAvail ? 'opacity-70 bg-slate-50' : ''}">
        <div class="flex space-x-3.5">
          <!-- Gambar Produk -->
          <div class="relative w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 bg-amber-50 rounded-xl overflow-hidden border border-amber-100 flex items-center justify-center">
            <img src="${menu.image_path || '/images/cireng-rujak.svg'}" alt="${menu.name}" class="w-full h-full object-cover">
            <!-- Badge Ketersediaan -->
            <span class="absolute top-1.5 left-1.5 text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-sm ${
              isAvail ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'
            }">
              ${isAvail ? 'Tersedia' : 'Habis'}
            </span>
          </div>

          <!-- Informasi Menu -->
          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between">
              <h3 class="font-extrabold text-sm sm:text-base text-slate-800 leading-snug line-clamp-2">${menu.name}</h3>
            </div>
            <p class="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">${menu.description || ''}</p>
            <p class="text-sm font-black text-orange-600 mt-2">${formatRupiah(menu.price)}</p>
          </div>
        </div>

        <!-- Tombol Aksi Tambah ke Keranjang -->
        <div class="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
          <span class="text-[11px] font-semibold text-slate-400">
            ${isAvail ? 'Fresh Made-to-order' : 'Stok habis sementara'}
          </span>

          ${!isAvail ? `
            <button disabled class="text-xs font-bold px-4 py-2 bg-slate-200 text-slate-400 rounded-xl cursor-not-allowed">
              Stok Habis
            </button>
          ` : inCart > 0 ? `
            <div class="flex items-center space-x-2 bg-orange-50 border border-orange-200 rounded-xl p-1">
              <button onclick="decrementItem(${menu.id})" class="w-7 h-7 bg-white text-orange-600 font-black rounded-lg shadow-sm flex items-center justify-center active:scale-95">
                <i class="fa-solid fa-minus text-xs"></i>
              </button>
              <span class="text-xs font-extrabold text-orange-700 w-5 text-center">${inCart}</span>
              <button onclick="incrementItem(${menu.id})" class="w-7 h-7 bg-orange-600 text-white font-black rounded-lg shadow-sm flex items-center justify-center active:scale-95">
                <i class="fa-solid fa-plus text-xs"></i>
              </button>
            </div>
          ` : `
            <button onclick="addToCart(${menu.id})" class="text-xs font-bold px-4 py-2 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white rounded-xl shadow-sm transition flex items-center">
              <i class="fa-solid fa-plus mr-1.5"></i> Tambah
            </button>
          `}
        </div>
      </div>
    `;
  }).join('');
}

// 3. Filter Kategori Menu
function filterCategory(cat) {
  currentCategory = cat;
  document.querySelectorAll('#categoryTabs .cat-pill').forEach(btn => {
    if (btn.innerText.includes(cat) || (cat === 'Semua' && btn.innerText.includes('Semua'))) {
      btn.className = 'cat-pill active px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition shadow-sm bg-orange-600 text-white';
    } else {
      btn.className = 'cat-pill px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition shadow-sm bg-white text-slate-700 hover:bg-orange-100';
    }
  });
  renderMenus();
}

// 4. Cart Operations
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

// 5. Checkout Modal & Bukti Bayar
function openCheckoutModal() {
  const modal = document.getElementById('checkoutModal');
  const listEl = document.getElementById('checkoutItemList');
  const items = Object.values(cart);

  if (items.length === 0) return;

  const totalPrice = items.reduce((acc, it) => acc + (it.menu.price * it.quantity), 0);

  listEl.innerHTML = items.map(it => `
    <div class="p-2.5 bg-white rounded-xl border border-slate-100 space-y-2">
      <div class="flex items-center justify-between">
        <div class="flex-1 pr-2">
          <p class="text-xs font-bold text-slate-800">${it.menu.name}</p>
          <p class="text-[11px] font-semibold text-orange-600">${formatRupiah(it.menu.price)} × ${it.quantity} = ${formatRupiah(it.menu.price * it.quantity)}</p>
        </div>
        <div class="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-lg p-1">
          <button onclick="decrementItem(${it.menu.id}); openCheckoutModal();" class="w-6 h-6 bg-white text-slate-600 rounded flex items-center justify-center shadow-xs">
            <i class="fa-solid fa-minus text-[10px]"></i>
          </button>
          <span class="text-xs font-bold text-slate-800 w-4 text-center">${it.quantity}</span>
          <button onclick="incrementItem(${it.menu.id}); openCheckoutModal();" class="w-6 h-6 bg-orange-600 text-white rounded flex items-center justify-center shadow-xs">
            <i class="fa-solid fa-plus text-[10px]"></i>
          </button>
        </div>
      </div>
      <input type="text" value="${it.notes || ''}" onchange="updateItemNotes(${it.menu.id}, this.value)" placeholder="Catatan item (cth: bumbu dipisah / sedang)" class="w-full text-[11px] px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-orange-500">
    </div>
  `).join('');

  document.getElementById('qrisTotalDisplay').innerText = formatRupiah(totalPrice);
  document.getElementById('modalFooterTotal').innerText = formatRupiah(totalPrice);

  modal.classList.remove('hidden');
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

  loadMenus();
});

// 6. Kirim Pesanan (Submit Order)
async function submitOrder() {
  const custName = document.getElementById('custName').value.trim();
  const custPhone = document.getElementById('custPhone').value.trim();
  const custNotes = document.getElementById('custNotes').value.trim();
  const proofFile = document.getElementById('proofFile').files[0];
  const submitBtn = document.getElementById('submitOrderBtn');

  if (!custName) {
    alert('Silakan masukkan Nama Pemesan untuk identifikasi antrean.');
    document.getElementById('custName').focus();
    return;
  }

  if (!custPhone) {
    alert('Silakan masukkan Nomor WhatsApp/HP untuk konfirmasi pesanan.');
    document.getElementById('custPhone').focus();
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
  formData.append('cart_data', JSON.stringify(cartPayload));

  if (proofFile) {
    formData.append('payment_proof', proofFile);
  }

  try {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i> Mengirim...';

    const res = await fetch('/api/orders', {
      method: 'POST',
      body: formData
    });

    const result = await res.json();

    if (result.success) {
      if (window.cirengAudio) {
        window.cirengAudio.playChime();
      }

      // Simpan kode pesanan terakhir di localStorage pembeli
      localStorage.setItem('cireng45_last_order', result.order_code);

      // Bersihkan keranjang
      cart = {};
      updateCartUI();

      // Arahkan langsung ke halaman pelacakan pesanan
      window.location.href = `/track?code=${encodeURIComponent(result.order_code)}`;
    } else {
      alert(`Pemesanan gagal: ${result.message}`);
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane mr-2"></i> Kirim Pesanan';
    }
  } catch (err) {
    console.error('Submit order error:', err);
    alert('Terjadi kendala jaringan saat mengirim pesanan. Silakan periksa koneksi internet Anda.');
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane mr-2"></i> Kirim Pesanan';
  }
}

