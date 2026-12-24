const mysql = require('mysql2/promise');
require('dotenv').config();

const connectionUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;

const poolConfig = connectionUrl
  ? {
      uri: connectionUrl,
      waitForConnections: true,
      connectionLimit: 15,
      queueLimit: 0,
      multipleStatements: true
    }
  : {
      host: process.env.DB_HOST || process.env.MYSQLHOST || '127.0.0.1',
      port: parseInt(process.env.DB_PORT || process.env.MYSQLPORT, 10) || 3306,
      user: process.env.DB_USER || process.env.MYSQLUSER || 'root',
      password:
        process.env.DB_PASSWORD !== undefined
          ? process.env.DB_PASSWORD
          : process.env.MYSQLPASSWORD !== undefined
          ? process.env.MYSQLPASSWORD
          : '',
      database: process.env.DB_NAME || process.env.MYSQLDATABASE || 'cireng45',
      waitForConnections: true,
      connectionLimit: 15,
      queueLimit: 0,
      multipleStatements: true,
      ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {})
    };

const pool = connectionUrl
  ? mysql.createPool(connectionUrl + (connectionUrl.includes('?') ? '&' : '?') + 'multipleStatements=true')
  : mysql.createPool(poolConfig);

// Promisified database helpers untuk query aman dengan prepared statements
const dbRun = async (sql, params = []) => {
  const [result] = await pool.execute(sql, params);
  return {
    lastID: result.insertId,
    insertId: result.insertId,
    changes: result.affectedRows,
    affectedRows: result.affectedRows
  };
};

const dbGet = async (sql, params = []) => {
  const [rows] = await pool.execute(sql, params);
  return rows.length > 0 ? rows[0] : null;
};

const dbAll = async (sql, params = []) => {
  const [rows] = await pool.execute(sql, params);
  return rows;
};

const dbExec = async (sql) => {
  return await pool.query(sql);
};

module.exports = {
  pool,
  dbRun,
  dbGet,
  dbAll,
  dbExec
};
