const bcrypt = require('bcryptjs');
const { dbGet, dbRun, dbAll } = require('../config/database');
const { initSchema } = require('./schema');

const seedDatabase = async () => {
  await initSchema();

  // 1. Seed Admin
  const existingAdmin = await dbGet('SELECT id FROM users WHERE username = ?', ['admin']);
  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await dbRun(
      `INSERT INTO users (name, username, password, role) VALUES (?, ?, ?, ?)`,
      ['Teh Awul & Teh Egi (Gerai Cireng 45)', 'admin', hashedPassword, 'admin']
    );
    console.log('Akun default admin berhasil dibuat: admin / admin123');
  }

  // 2. Seed Menu Awal Cireng 45
  const countMenu = await dbGet('SELECT COUNT(*) as count FROM menus');
  if (countMenu.count === 0) {
    const initialMenus = [
      {
        name: 'Cireng Isi Ayam Suwir Pedas Mercon',
        category: 'Cireng Isi',
        description: 'Menu andalan terlaris! Cireng renyah di luar kenyal di dalam, dengan isian ayam suwir melimpah dibumbui cabe pedas gurih mantap.',
        price: 3500,
        image_path: '/images/cireng-ayam-pedas.svg',
        is_available: 1
      },
      {
        name: 'Cireng Isi Keju Lumer Mozarella',
        category: 'Cireng Isi',
        description: 'Sensasi keju meleleh gurih di setiap gigitan. Perpaduan keju cheddar dan mozzarella premium yang lumer saat masih hangat.',
        price: 3500,
        image_path: '/images/cireng-keju.svg',
        is_available: 1
      },
      {
        name: 'Cireng Isi Bakso Pedas Rempah',
        category: 'Cireng Isi',
        description: 'Cincangan bakso sapi kenyal ditumis bumbu pedas rempah gurih khas Cirebon. Gurih pedas nagih!',
        price: 3500,
        image_path: '/images/cireng-bakso.svg',
        is_available: 1
      },
      {
        name: 'Cireng Isi Sosis Pedas Manis',
        category: 'Cireng Isi',
        description: 'Potongan sosis sapi lezat berpadu saus pedas manis gurih yang pas untuk camilan sore hari.',
        price: 3500,
        image_path: '/images/cireng-sosis.svg',
        is_available: 1
      },
      {
        name: 'Cireng Isi Kornet Pedas Gurih',
        category: 'Cireng Isi',
        description: 'Isian daging kornet sapi gurih dengan sentuhan cabe rawit pedas nikmat.',
        price: 3500,
        image_path: '/images/cireng-kornet.svg',
        is_available: 1
      },
      {
        name: 'Cireng Rujak Original (Porsi 10 pcs)',
        category: 'Cireng Rujak',
        description: '10 pcs cireng krispi daun bawang hangat disajikan lengkap dengan cocolan sambal rujak gula merah asam manis pedas kental.',
        price: 15000,
        image_path: '/images/cireng-rujak.svg',
        is_available: 1
      },
      {
        name: 'Cireng Crispy Mini Bumbu Balado',
        category: 'Cireng Crispy',
        description: 'Cireng koin renyah kriuk dengan taburan bumbu balado pedas manis gurih.',
        price: 10000,
        image_path: '/images/cireng-crispy.svg',
        is_available: 1
      },
      {
        name: 'Es Teh Manis Jumbo Segar',
        category: 'Minuman Segar',
        description: 'Es teh manis segar ukuran cup jumbo, cocok untuk menetralisir sensasi cireng pedas.',
        price: 4000,
        image_path: '/images/es-teh.svg',
        is_available: 1
      },
      {
        name: 'Es Jeruk Peras Asli',
        category: 'Minuman Segar',
        description: 'Minuman jeruk peras asli dengan rasa asam manis segar alami dan es batu dingin.',
        price: 5000,
        image_path: '/images/es-jeruk.svg',
        is_available: 1
      }
    ];

    for (const menu of initialMenus) {
      await dbRun(
        `INSERT INTO menus (name, category, description, price, image_path, is_available) VALUES (?, ?, ?, ?, ?, ?)`,
        [menu.name, menu.category, menu.description, menu.price, menu.image_path, menu.is_available]
      );
    }
    console.log(`Berhasil menambahkan ${initialMenus.length} menu awal Cireng 45.`);
  }
};

module.exports = { seedDatabase };
