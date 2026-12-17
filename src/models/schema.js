const { dbExec, dbAll } = require('../config/database');

const initSchema = async () => {
  const schemaSql = `
    -- Tabel Pengguna (Admin & Kasir)
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      username VARCHAR(100) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(50) DEFAULT 'admin',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    -- Tabel Menu Cireng & Minuman
    CREATE TABLE IF NOT EXISTS menus (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      category VARCHAR(100) DEFAULT 'Cireng Isi',
      description TEXT,
      price INT NOT NULL,
      image_path VARCHAR(255),
      is_available TINYINT(1) DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    -- Tabel Pesanan (Orders)
    CREATE TABLE IF NOT EXISTS orders (
      id INT AUTO_INCREMENT PRIMARY KEY,
      order_code VARCHAR(100) NOT NULL UNIQUE,
      customer_name VARCHAR(255) NOT NULL,
      customer_phone VARCHAR(50) NOT NULL,
      total_amount INT NOT NULL,
      payment_method VARCHAR(30) DEFAULT 'qris',
      payment_proof VARCHAR(255),
      payment_status VARCHAR(50) DEFAULT 'pending_verification',
      order_status VARCHAR(50) DEFAULT 'pending',
      cancel_reason TEXT,
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_orders_code (order_code),
      INDEX idx_orders_status (order_status),
      INDEX idx_orders_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    -- Tabel Item Pesanan (Order Items)
    CREATE TABLE IF NOT EXISTS order_items (
      id INT AUTO_INCREMENT PRIMARY KEY,
      order_id INT NOT NULL,
      menu_id INT NOT NULL,
      menu_name VARCHAR(255) NOT NULL,
      quantity INT NOT NULL,
      unit_price INT NOT NULL,
      subtotal INT NOT NULL,
      notes TEXT,
      FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
      FOREIGN KEY (menu_id) REFERENCES menus (id) ON DELETE RESTRICT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `;

  await dbExec(schemaSql);

  // Migrasi aman jika tabel orders sudah ada sebelum kolom payment_method ditambahkan
  const cols = await dbAll("SHOW COLUMNS FROM orders LIKE 'payment_method'");
  if (cols.length === 0) {
    await dbExec("ALTER TABLE orders ADD COLUMN payment_method VARCHAR(30) DEFAULT 'qris' AFTER total_amount");
    console.log('Migrasi MySQL: Kolom payment_method ditambahkan ke tabel orders.');
  }

  console.log('Skema database MySQL berhasil diinisialisasi.');
};

module.exports = { initSchema };
