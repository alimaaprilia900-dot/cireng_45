const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT, 10) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
  database: process.env.DB_NAME || 'cireng45',
  waitForConnections: true,
  connectionLimit: 15,
  queueLimit: 0,
  multipleStatements: true
});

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
