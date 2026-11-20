const bcrypt = require('bcryptjs');
const { dbGet, dbRun, dbAll } = require('../config/database');
const { initSchema } = require('./schema');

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

  // 2. Daftar Menu Resmi UMKM Cireng 45 Watubelah
  // - Varian cireng melimpah, start Rp 2.000
  // - Kecuali Keju Rp 3.000 & Jando Rp 3.000
  // - Cireng Kuah Keju Spesial Rp 10.000
  // - Es Teh Sejahtera Rp 2.500
  // - Es Jeruk Peras Rp 5.000
  const initialMenus = [
    {
      name: 'Cireng Isi Ayam Suwir Pedas Mercon',
      category: 'Cireng Isi',
      description: 'Cireng renyah kenyal dengan isian suwiran daging ayam melimpah bumbu mercon pedas nampol.',
      price: 2000,
      image_path: '/images/cireng-ayam-pedas.svg',
      is_available: 1
    },
    {
      name: 'Cireng Isi Ayam Original Gurih',
      category: 'Cireng Isi',
      description: 'Isian suwiran ayam gurih bumbu rempah kuning tidak pedas, cocok untuk yang tidak suka pedas.',
      price: 2000,
      image_path: '/images/cireng-ayam-original.svg',
      is_available: 1
    },
    {
      name: 'Cireng Isi Bakso Pedas Rempah',
      category: 'Cireng Isi',
      description: 'Cincangan bakso sapi kenyal gurih dibalut bumbu cabe rempah spesial.',
      price: 2000,
      image_path: '/images/cireng-bakso.svg',
      is_available: 1
    },
    {
      name: 'Cireng Isi Sosis Pedas Manis',
      category: 'Cireng Isi',
      description: 'Potongan sosis sapi berkualitas ditumis bumbu pedas manis gurih nagih.',
      price: 2000,
      image_path: '/images/cireng-sosis.svg',
      is_available: 1
    },
    {
      name: 'Cireng Isi Kornet Pedas Gurih',
      category: 'Cireng Isi',
      description: 'Daging kornet sapi gurih berpadu potongan cabai rawit pedas nikmat.',
      price: 2000,
      image_path: '/images/cireng-kornet.svg',
      is_available: 1
    },
    {
      name: 'Cireng Isi Ati Ampela Pedas Mercon',
      category: 'Cireng Isi',
      description: 'Cacahan ati ampela ayam segar dibumbui balado cabe rawit pedas gurih sedap.',
      price: 2000,
      image_path: '/images/cireng-ati-ampela.svg',
      is_available: 1
    },
    {
      name: 'Cireng Isi Usus Mercon Pedas',
      category: 'Cireng Isi',
      description: 'Tumisan usus ayam kenyal pedas gurih dengan aroma daun jeruk wangi mantap.',
      price: 2000,
      image_path: '/images/cireng-usus.svg',
      is_available: 1
    },
    {
      name: 'Cireng Isi Abon Sapi Gurih',
      category: 'Cireng Isi',
      description: 'Isian abon sapi asli yang manis gurih berpadu dengan tekstur cireng yang crispy dan kenyal.',
      price: 2000,
      image_path: '/images/cireng-bakso.svg',
      is_available: 1
    },
    {
      name: 'Cireng Isi Keju Lumer Mozarella',
      category: 'Cireng Isi',
      description: 'Perpaduan keju cheddar dan mozzarella premium yang lumer meleleh saat digigit hangat-hangat.',
      price: 3000,
      image_path: '/images/cireng-keju.svg',
      is_available: 1
    },
    {
      name: 'Cireng Isi Jando Sapi Pedas',
      category: 'Cireng Isi',
      description: 'Varian favorit istimewa! Potongan lemak tetelan jando sapi kenyal gurih berminyak pedas nampol.',
      price: 3000,
      image_path: '/images/cireng-jando.svg',
      is_available: 1
    },
    {
      name: 'Cireng Kuah Keju Spesial',
      category: 'Cireng Kuah',
      description: 'Sajian cireng kenyal hangat disiram kuah keju kental gurih creamy dengan taburan bubuk cabai pedas.',
      price: 10000,
      image_path: '/images/cireng-kuah-keju.svg',
      is_available: 1
    },
    {
      name: 'Es Teh Sejahtera',
      category: 'Minuman Segar',
      description: 'Es teh manis segar pelepas dahaga dan penyejuk nikmat sehabis makan cireng pedas.',
      price: 2500,
      image_path: '/images/es-teh.svg',
      is_available: 1
    },
    {
      name: 'Es Jeruk Peras Asli',
      category: 'Minuman Segar',
      description: 'Perasan jeruk asli segar alami dengan rasa asam manis dingin menyegarkan.',
      price: 5000,
      image_path: '/images/es-jeruk.svg',
      is_available: 1
    }
  ];

  // Pastikan menu selalu ada tanpa menghapus data pesanan pembeli
  const countMenu = await dbGet('SELECT COUNT(*) as count FROM menus');
  if (countMenu.count === 0) {
    for (const menu of initialMenus) {
      await dbRun(
        `INSERT INTO menus (name, category, description, price, image_path, is_available) VALUES (?, ?, ?, ?, ?, ?)`,
        [menu.name, menu.category, menu.description, menu.price, menu.image_path, menu.is_available]
      );
    }
    console.log(`Berhasil menambahkan ${initialMenus.length} menu resmi Cireng 45.`);
  } else {
    // Sinkronisasi update nama/harga menu jika ada perbedaan
    for (const menu of initialMenus) {
      const existing = await dbGet('SELECT id FROM menus WHERE name = ?', [menu.name]);
      if (!existing) {
        await dbRun(
          `INSERT INTO menus (name, category, description, price, image_path, is_available) VALUES (?, ?, ?, ?, ?, ?)`,
          [menu.name, menu.category, menu.description, menu.price, menu.image_path, menu.is_available]
        );
      }
    }
  }
};

module.exports = { seedDatabase };
