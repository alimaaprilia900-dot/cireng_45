const bcrypt = require('bcryptjs');
const { dbGet, dbRun } = require('../config/database');
const { initSchema } = require('./schema');

const OFFICIAL_MENUS = [
  // ================= CIRENG PRASMANAN (RP 2.000) =================
  {
    name: 'Cireng Ayam Original',
    category: 'Cireng Isi',
    description: 'Tanpa tanda • Isian ayam suwir gurih bumbu rempah tidak pedas, renyah di luar kenyal di dalam.',
    price: 2000,
    image_path: '/images/cireng-ayam-original.svg',
    is_available: 1
  },
  {
    name: 'Cireng Ayam Cabe Merah',
    category: 'Cireng Isi',
    description: '1 titik merah • Isian ayam suwir pedas bumbu cabe merah nampol khas Cireng 45.',
    price: 2000,
    image_path: '/images/cireng-ayam-pedas.svg',
    is_available: 1
  },
  {
    name: 'Cireng Ayam Cabe Hijau',
    category: 'Cireng Isi',
    description: '1 titik hijau • Ayam suwir gurih dengan tumisan sambal cabe hijau segar wangi.',
    price: 2000,
    image_path: '/images/cireng-cabe-hijau.svg',
    is_available: 1
  },
  {
    name: 'Cireng Ayam Bumbu Seblak',
    category: 'Cireng Isi',
    description: '1 titik coklat • Perpaduan isian ayam suwir dengan aroma kencur bumbu seblak pedas sedap.',
    price: 2000,
    image_path: '/images/cireng-seblak.svg',
    is_available: 1
  },
  {
    name: 'Cireng Bakso Pedas',
    category: 'Cireng Isi',
    description: '1 titik biru • Potongan bakso kenyal dibumbui sambal pedas gurih bikin nagih.',
    price: 2000,
    image_path: '/images/cireng-bakso.svg',
    is_available: 1
  },
  {
    name: 'Cireng Bakso Cabe Garam',
    category: 'Cireng Isi',
    description: 'Isian bakso sapi gurih dengan taburan bumbu cabe garam bawang putih crispy.',
    price: 2000,
    image_path: '/images/cireng-bakso.svg',
    is_available: 1
  },
  {
    name: 'Cireng Kornet Pedas',
    category: 'Cireng Isi',
    description: '2 titik biru • Isian daging kornet sapi gurih berpadu cabai pedas nikmat.',
    price: 2000,
    image_path: '/images/cireng-kornet.svg',
    is_available: 1
  },
  {
    name: 'Cireng Kornet Cabe Garam',
    category: 'Cireng Isi',
    description: '3 titik biru • Kornet sapi lezat dengan sensasi pedas gurih bumbu cabe garam.',
    price: 2000,
    image_path: '/images/cireng-kornet.svg',
    is_available: 1
  },
  {
    name: 'Cireng Kulit Pedas',
    category: 'Cireng Isi',
    description: '2 titik hijau • Tumisan kulit ayam gurih kenyal dengan bumbu pedas mantap.',
    price: 2000,
    image_path: '/images/cireng-kulit.svg',
    is_available: 1
  },
  {
    name: 'Cireng Ati Pedas',
    category: 'Cireng Isi',
    description: '3 titik hijau • Cacahan ati ampela ayam segar berbumbu balado pedas gurih.',
    price: 2000,
    image_path: '/images/cireng-ati-ampela.svg',
    is_available: 1
  },
  {
    name: 'Cireng Usus Pedas',
    category: 'Cireng Isi',
    description: '3 titik merah • Tumisan usus ayam pedas mercon wangi daun jeruk.',
    price: 2000,
    image_path: '/images/cireng-usus.svg',
    is_available: 1
  },
  {
    name: 'Cireng Seblak Kerupuk',
    category: 'Cireng Isi',
    description: '2 titik kuning • Isian kerupuk seblak kenyal pedas khas bumbu kencur.',
    price: 2000,
    image_path: '/images/cireng-seblak.svg',
    is_available: 1
  },

  // ================= CIRENG PRASMANAN SPESIAL (RP 3.000) =================
  {
    name: 'Cireng Keju Lumer',
    category: 'Cireng Isi',
    description: '1 titik kuning • Varian favorit! Isian keju lumer gurih meleleh saat masih hangat.',
    price: 3000,
    image_path: '/images/cireng-keju.svg',
    is_available: 1
  },
  {
    name: 'Cireng Jando Pedas',
    category: 'Cireng Isi',
    description: '2 titik merah • Tetelan jando sapi kenyal gurih berminyak dengan sambal pedas nampol.',
    price: 3000,
    image_path: '/images/cireng-jando.svg',
    is_available: 1
  },
  {
    name: 'Cireng Beef Teriyaki',
    category: 'Cireng Isi',
    description: '2 titik coklat • Irisan daging sapi dengan saus teriyaki manis gurih spesial.',
    price: 3000,
    image_path: '/images/cireng-beef.svg',
    is_available: 1
  },
  {
    name: 'Cireng Beef Pedas',
    category: 'Cireng Isi',
    description: '3 titik coklat • Irisan daging sapi lezat dibalut bumbu pedas mantap.',
    price: 3000,
    image_path: '/images/cireng-beef.svg',
    is_available: 1
  },

  // ================= CIRENG KUAH KEJU CREAMY =================
  {
    name: 'Cireng Kuah Keju Creamy',
    category: 'Cireng Kuah',
    description: 'Porsi lengkap cireng hangat siram kuah keju creamy! Free Topping: Bumbu Tabur, Chili Oil, & Bumbu Seblak.',
    price: 10000,
    image_path: '/images/cireng-kuah-keju.svg',
    is_available: 1
  },

  // ================= TEH SEJAHTERA: TEA SERIES =================
  {
    name: 'Jasmine Tea (Es Teh Sejahtera)',
    category: 'Tea Series',
    description: 'Teh melati khas Teh Sejahtera yang wangi, manis pas, dan menyegarkan.',
    price: 2500,
    image_path: '/images/es-teh.svg',
    is_available: 1
  },
  {
    name: 'Lemon Tea',
    category: 'Tea Series',
    description: 'Perpaduan teh segar Teh Sejahtera dengan perasan lemon asam manis menyegarkan.',
    price: 5000,
    image_path: '/images/es-jeruk.svg',
    is_available: 1
  },
  {
    name: 'Grape Tea',
    category: 'Tea Series',
    description: 'Kesegaran teh dengan rasa buah anggur manis segar.',
    price: 5000,
    image_path: '/images/tea-series.svg',
    is_available: 1
  },
  {
    name: 'Strawberry Tea',
    category: 'Tea Series',
    description: 'Teh buah stroberi manis asam yang segar menemani santap cireng pedas.',
    price: 5000,
    image_path: '/images/tea-series.svg',
    is_available: 1
  },
  {
    name: 'Mango Tea',
    category: 'Tea Series',
    description: 'Aroma dan rasa mangga tropis manis berpadu dengan teh dingin segar.',
    price: 5000,
    image_path: '/images/es-jeruk.svg',
    is_available: 1
  },
  {
    name: 'Apple Tea',
    category: 'Tea Series',
    description: 'Teh rasa buah apel segar yang manis dan ringan di tenggorokan.',
    price: 5000,
    image_path: '/images/tea-series.svg',
    is_available: 1
  },
  {
    name: 'Lychee Tea',
    category: 'Tea Series',
    description: 'Teh leci wangi dan manis menyegarkan favorit mahasiswa.',
    price: 5000,
    image_path: '/images/tea-series.svg',
    is_available: 1
  },
  {
    name: 'Blueberry Tea',
    category: 'Tea Series',
    description: 'Varian fruit tea rasa blueberry segar dingin.',
    price: 5000,
    image_path: '/images/tea-series.svg',
    is_available: 1
  },
  {
    name: 'Kiwi Tea',
    category: 'Tea Series',
    description: 'Kesegaran teh dengan sensasi rasa buah kiwi yang unik dan segar.',
    price: 5000,
    image_path: '/images/tea-series.svg',
    is_available: 1
  },
  {
    name: 'Teh Hijau',
    category: 'Tea Series',
    description: 'Seduhan teh hijau asli Teh Sejahtera yang harum, segar, dan menenangkan.',
    price: 5000,
    image_path: '/images/tea-series.svg',
    is_available: 1
  },
  {
    name: 'Rosella Tea',
    category: 'Tea Series',
    description: 'Teh bunga rosella berwarna merah cantik dengan rasa asam manis alami menyegarkan.',
    price: 7000,
    image_path: '/images/tea-series.svg',
    is_available: 1
  },
  {
    name: 'Bunga Telang Tea',
    category: 'Tea Series',
    description: 'Teh herbal bunga telang biru keunguan yang segar dan kaya antioksidan.',
    price: 7000,
    image_path: '/images/tea-series.svg',
    is_available: 1
  },

  // ================= TEH SEJAHTERA: SPECIAL SERIES =================
  {
    name: 'Magic Water',
    category: 'Special Series',
    description: 'Minuman segar spesial bening dengan sensasi rasa manis unik khas Teh Sejahtera.',
    price: 8000,
    image_path: '/images/special-series.svg',
    is_available: 1
  },
  {
    name: 'Milo Cheese',
    category: 'Special Series',
    description: 'Cokelat Milo kental dingin berpadu cream cheese lembut gurih di atasnya.',
    price: 12000,
    image_path: '/images/special-series.svg',
    is_available: 1
  },
  {
    name: 'Kopi Susu Gula Aren',
    category: 'Special Series',
    description: 'Perpaduan kopi pilihan, susu creamy, dan manis legit gula aren asli.',
    price: 12000,
    image_path: '/images/special-series.svg',
    is_available: 1
  },
  {
    name: 'Kopi Susu Spesial',
    category: 'Special Series',
    description: 'Racikan es kopi susu creamy khas Teh Sejahtera dengan cita rasa bold dan lembut.',
    price: 12000,
    image_path: '/images/special-series.svg',
    is_available: 1
  },

  // ================= TEH SEJAHTERA: MILKY SERIES =================
  {
    name: 'Teh Tarik',
    category: 'Milky Series',
    description: 'Teh tarik susu creamy dengan buih lembut dan rasa manis gurih pas.',
    price: 8000,
    image_path: '/images/milky-series.svg',
    is_available: 1
  },
  {
    name: 'Tjampolay Susu',
    category: 'Milky Series',
    description: 'Sirup Tjampolay legendaris khas Cirebon dipadu susu dingin yang creamy!',
    price: 8000,
    image_path: '/images/milky-series.svg',
    is_available: 1
  },
  {
    name: 'Cotton Cheese',
    category: 'Milky Series',
    description: 'Minuman susu rasa cotton candy manis lembut dengan topping cream cheese gurih.',
    price: 10000,
    image_path: '/images/milky-series.svg',
    is_available: 1
  },
  {
    name: 'Vanilla Cheese',
    category: 'Milky Series',
    description: 'Susu vanilla lembut wangi dipadukan foam cheese gurih creamy.',
    price: 10000,
    image_path: '/images/milky-series.svg',
    is_available: 1
  },
  {
    name: 'Choco Cheese',
    category: 'Milky Series',
    description: 'Cokelat susu pekat dingin dengan lapisan cream cheese lembut.',
    price: 10000,
    image_path: '/images/milky-series.svg',
    is_available: 1
  },
  {
    name: 'Taro Cheese',
    category: 'Milky Series',
    description: 'Minuman susu taro ungu creamy dengan topping keju lembut gurih.',
    price: 10000,
    image_path: '/images/milky-series.svg',
    is_available: 1
  },
  {
    name: 'Red Velvet Cheese',
    category: 'Milky Series',
    description: 'Susu red velvet manis mewah berpadu foam keju creamy.',
    price: 10000,
    image_path: '/images/milky-series.svg',
    is_available: 1
  },
  {
    name: 'Banana Cheese',
    category: 'Milky Series',
    description: 'Susu pisang wangi manis dipadukan cream cheese lembut.',
    price: 10000,
    image_path: '/images/milky-series.svg',
    is_available: 1
  },
  {
    name: 'Salted Caramel',
    category: 'Milky Series',
    description: 'Susu karamel gurih manis dengan sensasi salted caramel creamy.',
    price: 10000,
    image_path: '/images/milky-series.svg',
    is_available: 1
  },

  // ================= TEH SEJAHTERA: THAI TEA SERIES =================
  {
    name: 'Thai Tea Cheese',
    category: 'Thai Tea Series',
    description: 'Thai tea autentik wangi teh Thailand dengan topping cream cheese gurih.',
    price: 10000,
    image_path: '/images/thai-tea-series.svg',
    is_available: 1
  },
  {
    name: 'Thai Tea Oreo',
    category: 'Thai Tea Series',
    description: 'Thai tea creamy segar dengan taburan remahan biskuit Oreo renyah.',
    price: 10000,
    image_path: '/images/thai-tea-series.svg',
    is_available: 1
  },
  {
    name: 'Thai Tea Choco',
    category: 'Thai Tea Series',
    description: 'Perpaduan Thai tea creamy dan saus cokelat manis nikmat.',
    price: 10000,
    image_path: '/images/thai-tea-series.svg',
    is_available: 1
  },
  {
    name: 'Thai Tea Vanilla',
    category: 'Thai Tea Series',
    description: 'Thai tea susu dengan sentuhan aroma vanilla lembut yang manis pas.',
    price: 10000,
    image_path: '/images/thai-tea-series.svg',
    is_available: 1
  },
  {
    name: 'Thai Greentea Cheese',
    category: 'Thai Tea Series',
    description: 'Thai green tea matcha wangi dengan foam cream cheese gurih.',
    price: 10000,
    image_path: '/images/thai-tea-series.svg',
    is_available: 1
  },
  {
    name: 'Thai Greentea Chocolate',
    category: 'Thai Tea Series',
    description: 'Kombinasi Thai green tea segar dan cokelat manis creamy.',
    price: 10000,
    image_path: '/images/thai-tea-series.svg',
    is_available: 1
  },
  {
    name: 'Thai Greentea Oreo',
    category: 'Thai Tea Series',
    description: 'Thai green tea creamy lengkap dengan taburan Oreo crunchy.',
    price: 10000,
    image_path: '/images/thai-tea-series.svg',
    is_available: 1
  },
  {
    name: 'Thai Greentea Vanilla',
    category: 'Thai Tea Series',
    description: 'Thai green tea lembut dengan rasa vanilla manis menyegarkan.',
    price: 10000,
    image_path: '/images/thai-tea-series.svg',
    is_available: 1
  }
];

const seedDatabase = async () => {
  await initSchema();

  // 1. Seed Admin Teh Awul & Teh Egi jika belum ada
  const existingAdmin = await dbGet('SELECT id FROM users WHERE username = ?', ['admin']);
  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await dbRun(
      `INSERT INTO users (name, username, password, role) VALUES (?, ?, ?, ?)`,
      ['Teh Awul & Teh Egi (Gerai Cireng 45)', 'admin', hashedPassword, 'admin']
    );
    console.log('Akun default kasir berhasil dibuat: admin / admin123');
  }

  // 2. Sinkronisasi ke Daftar Menu Resmi (Cireng Prasmanan + Cireng Kuah Keju Creamy + Teh Sejahtera)
  const needsSync = await dbGet(
    "SELECT id FROM menus WHERE name IN ('Es Jeruk Peras Asli', 'Cireng Isi Abon Sapi Gurih', 'Cireng Kuah Keju Spesial')"
  );
  const countMenu = await dbGet('SELECT COUNT(*) as count FROM menus');
  const hasBeef = await dbGet("SELECT id FROM menus WHERE name = 'Cireng Beef Teriyaki'");
  const hasMilky = await dbGet("SELECT id FROM menus WHERE name = 'Tjampolay Susu'");

  if (needsSync || !hasBeef || !hasMilky || countMenu.count < OFFICIAL_MENUS.length) {
    console.log('Menyinkronkan katalog menu resmi Cireng 45 & Teh Sejahtera...');
    await dbRun('SET FOREIGN_KEY_CHECKS = 0');
    await dbRun('TRUNCATE TABLE menus');
    await dbRun('SET FOREIGN_KEY_CHECKS = 1');

    for (const menu of OFFICIAL_MENUS) {
      await dbRun(
        `INSERT INTO menus (name, category, description, price, image_path, is_available) VALUES (?, ?, ?, ?, ?, ?)`,
        [menu.name, menu.category, menu.description, menu.price, menu.image_path, menu.is_available]
      );
    }
    console.log(`Berhasil menyinkronkan ${OFFICIAL_MENUS.length} menu resmi Cireng 45 & Teh Sejahtera.`);
  }
};

module.exports = { seedDatabase, OFFICIAL_MENUS };
