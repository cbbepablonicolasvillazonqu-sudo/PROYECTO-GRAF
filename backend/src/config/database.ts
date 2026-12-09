import mysql, { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

export const pool: Pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'autoparts_user',
  password: process.env.DB_PASSWORD || 'autoparts_pass_2026',
  database: process.env.DB_NAME || 'autoparts_mvp',
  waitForConnections: true,
  connectionLimit: 20,
  queueLimit: 0,
  decimalNumbers: true,
  charset: 'utf8mb4'
});

export async function query<T = RowDataPacket[]>(sql: string, params: any[] = []): Promise<T> {
  const [rows] = await pool.query(sql, params);
  return rows as T;
}

export async function execute(sql: string, params: any[] = []): Promise<ResultSetHeader> {
  const [result] = await pool.execute(sql, params);
  return result as ResultSetHeader;
}

export async function withTransaction<T>(callback: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await callback(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

export async function initializeDatabase(retries = 10, delayMs = 3000): Promise<void> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const conn = await pool.getConnection();
      await conn.ping();

      const statements = [
        `CREATE TABLE IF NOT EXISTS platform_settings (
          id INT AUTO_INCREMENT PRIMARY KEY,
          commission_rate DECIMAL(5,2) NOT NULL DEFAULT 10.00,
          base_shipping_cost DECIMAL(10,2) NOT NULL DEFAULT 15.00,
          tax_rate DECIMAL(5,2) NOT NULL DEFAULT 19.00,
          support_email VARCHAR(150) NOT NULL DEFAULT 'soporte@autoparts-marketplace.com',
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        `CREATE TABLE IF NOT EXISTS users (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(150) NOT NULL,
          email VARCHAR(150) NOT NULL UNIQUE,
          password_hash VARCHAR(255) NOT NULL,
          role ENUM('BUYER','SELLER','ADMIN') NOT NULL DEFAULT 'BUYER',
          status ENUM('ACTIVE','SUSPENDED','PENDING_VERIFICATION') NOT NULL DEFAULT 'ACTIVE',
          shop_name VARCHAR(150) NULL,
          tax_id VARCHAR(50) NULL,
          phone VARCHAR(40) NULL,
          city VARCHAR(100) NULL,
          warranty_policy TEXT NULL,
          verified_seller TINYINT(1) NOT NULL DEFAULT 0,
          balance DECIMAL(12,2) NOT NULL DEFAULT 0.00,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        `CREATE TABLE IF NOT EXISTS addresses (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL,
          label VARCHAR(80) NOT NULL,
          recipient_name VARCHAR(150) NOT NULL,
          street VARCHAR(255) NOT NULL,
          city VARCHAR(100) NOT NULL,
          state VARCHAR(100) NOT NULL,
          zip_code VARCHAR(30) NOT NULL,
          phone VARCHAR(40) NOT NULL,
          is_default TINYINT(1) NOT NULL DEFAULT 0
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        `CREATE TABLE IF NOT EXISTS categories (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(120) NOT NULL,
          slug VARCHAR(140) NOT NULL UNIQUE,
          parent_id INT NULL,
          description TEXT NULL,
          icon VARCHAR(80) NULL,
          is_active TINYINT(1) NOT NULL DEFAULT 1
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        `CREATE TABLE IF NOT EXISTS vehicles_master (
          id INT AUTO_INCREMENT PRIMARY KEY,
          make VARCHAR(100) NOT NULL,
          model VARCHAR(100) NOT NULL,
          year_from INT NOT NULL,
          year_to INT NOT NULL,
          engine VARCHAR(100) NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        `CREATE TABLE IF NOT EXISTS user_garage (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL,
          vehicle_id INT NOT NULL,
          nickname VARCHAR(120) NULL,
          vin VARCHAR(50) NULL,
          is_primary TINYINT(1) NOT NULL DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        `CREATE TABLE IF NOT EXISTS parts (
          id INT AUTO_INCREMENT PRIMARY KEY,
          seller_id INT NOT NULL,
          category_id INT NOT NULL,
          sku VARCHAR(80) NOT NULL,
          oem_number VARCHAR(80) NOT NULL,
          name VARCHAR(200) NOT NULL,
          description TEXT NULL,
          condition_type ENUM('NEW_OEM','NEW_AFTERMARKET','USED') NOT NULL DEFAULT 'NEW_AFTERMARKET',
          brand VARCHAR(100) NOT NULL,
          price DECIMAL(12,2) NOT NULL,
          discount_percent DECIMAL(5,2) NOT NULL DEFAULT 0.00,
          stock INT NOT NULL DEFAULT 0,
          min_stock_alert INT NOT NULL DEFAULT 3,
          image_url VARCHAR(500) NULL,
          weight_kg DECIMAL(8,2) NULL DEFAULT 1.00,
          dimensions VARCHAR(100) NULL,
          status ENUM('ACTIVE','PAUSED','BANNED') NOT NULL DEFAULT 'ACTIVE',
          warranty_months INT NOT NULL DEFAULT 6,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        `CREATE TABLE IF NOT EXISTS part_compatibility (
          id INT AUTO_INCREMENT PRIMARY KEY,
          part_id INT NOT NULL,
          vehicle_id INT NOT NULL,
          notes VARCHAR(255) NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        `CREATE TABLE IF NOT EXISTS favorites (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL,
          part_id INT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        `CREATE TABLE IF NOT EXISTS questions (
          id INT AUTO_INCREMENT PRIMARY KEY,
          part_id INT NOT NULL,
          buyer_id INT NOT NULL,
          question_text TEXT NOT NULL,
          answer_text TEXT NULL,
          answered_at TIMESTAMP NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        `CREATE TABLE IF NOT EXISTS orders (
          id INT AUTO_INCREMENT PRIMARY KEY,
          order_number VARCHAR(50) NOT NULL UNIQUE,
          buyer_id INT NOT NULL,
          shipping_address_json TEXT NOT NULL,
          subtotal DECIMAL(12,2) NOT NULL,
          tax_amount DECIMAL(12,2) NOT NULL,
          shipping_cost DECIMAL(12,2) NOT NULL,
          platform_fee DECIMAL(12,2) NOT NULL,
          total_amount DECIMAL(12,2) NOT NULL,
          status ENUM('PAID','PROCESSING','SHIPPED','DELIVERED','DISPUTED','REFUNDED') NOT NULL DEFAULT 'PAID',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        `CREATE TABLE IF NOT EXISTS order_items (
          id INT AUTO_INCREMENT PRIMARY KEY,
          order_id INT NOT NULL,
          part_id INT NOT NULL,
          seller_id INT NOT NULL,
          part_name VARCHAR(200) NOT NULL,
          oem_number VARCHAR(80) NOT NULL,
          quantity INT NOT NULL,
          unit_price DECIMAL(12,2) NOT NULL,
          subtotal DECIMAL(12,2) NOT NULL,
          item_status ENUM('PAID','PREPARING','SHIPPED','IN_TRANSIT','DELIVERED','RETURN_REQUESTED','REFUNDED') NOT NULL DEFAULT 'PAID',
          tracking_number VARCHAR(100) NULL,
          carrier_name VARCHAR(100) NULL,
          shipped_at TIMESTAMP NULL,
          delivered_at TIMESTAMP NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        `CREATE TABLE IF NOT EXISTS payments (
          id INT AUTO_INCREMENT PRIMARY KEY,
          order_id INT NOT NULL,
          transaction_code VARCHAR(80) NOT NULL,
          payment_method ENUM('CREDIT_CARD','DEBIT_CARD','BANK_TRANSFER') NOT NULL DEFAULT 'CREDIT_CARD',
          card_holder VARCHAR(150) NULL,
          card_last4 VARCHAR(10) NULL,
          amount DECIMAL(12,2) NOT NULL,
          status ENUM('APPROVED','REJECTED','REFUNDED') NOT NULL DEFAULT 'APPROVED',
          invoice_number VARCHAR(80) NOT NULL,
          paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        `CREATE TABLE IF NOT EXISTS reviews (
          id INT AUTO_INCREMENT PRIMARY KEY,
          order_id INT NOT NULL,
          part_id INT NOT NULL,
          buyer_id INT NOT NULL,
          seller_id INT NOT NULL,
          rating INT NOT NULL,
          comment TEXT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        `CREATE TABLE IF NOT EXISTS disputes (
          id INT AUTO_INCREMENT PRIMARY KEY,
          order_id INT NOT NULL,
          order_item_id INT NOT NULL,
          buyer_id INT NOT NULL,
          seller_id INT NOT NULL,
          reason VARCHAR(150) NOT NULL,
          description TEXT NOT NULL,
          seller_response TEXT NULL,
          status ENUM('OPEN','SELLER_RESPONDED','RESOLVED_REFUND','RESOLVED_RELEASED') NOT NULL DEFAULT 'OPEN',
          admin_resolution_notes TEXT NULL,
          resolved_by INT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          resolved_at TIMESTAMP NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        `CREATE TABLE IF NOT EXISTS payout_requests (
          id INT AUTO_INCREMENT PRIMARY KEY,
          seller_id INT NOT NULL,
          amount DECIMAL(12,2) NOT NULL,
          bank_info VARCHAR(255) NOT NULL,
          status ENUM('PENDING','PAID','REJECTED') NOT NULL DEFAULT 'PENDING',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
      ];

      for (const sql of statements) {
        await conn.query(sql);
      }

      const [settingsRows] = await conn.query<RowDataPacket[]>('SELECT COUNT(*) as total FROM platform_settings');
      if (!settingsRows[0] || Number(settingsRows[0].total) === 0) {
        await conn.query(`
          INSERT INTO platform_settings (commission_rate, base_shipping_cost, tax_rate, support_email)
          VALUES (10.00, 15.00, 19.00, 'soporte@autoparts-marketplace.com')
        `);
      }

      conn.release();
      console.log('[DB] Conectado exitosamente a MariaDB (autoparts_mvp) y esquema verificado.');
      return;
    } catch (error: any) {
      console.warn(`[DB] Intento ${attempt}/${retries} de conexión a MariaDB falló: ${error.message}`);
      if (attempt === retries) {
        console.error('[DB] No se pudo establecer conexión inicial a MariaDB tras múltiples intentos.');
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}
