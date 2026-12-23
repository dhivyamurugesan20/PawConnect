import mysql from 'mysql2/promise';

function sanitizeIdentifier(name) {
  if (!/^[A-Za-z0-9_]+$/.test(name)) {
    throw new Error(`Invalid MySQL database identifier: ${name}`);
  }
  return `\`${name}\``;
}

export async function ensureDatabaseExists(mysqlConfig) {
  const bootstrap = await mysql.createConnection({
    host: mysqlConfig.host,
    port: mysqlConfig.port,
    user: mysqlConfig.user,
    password: mysqlConfig.password,
    charset: 'utf8mb4',
  });
  try {
    const dbIdent = sanitizeIdentifier(mysqlConfig.database);
    await bootstrap.query(
      `CREATE DATABASE IF NOT EXISTS ${dbIdent} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await bootstrap.end();
  }
}

export async function openDatabase(mysqlConfig) {
  await ensureDatabaseExists(mysqlConfig);
  const pool = mysql.createPool({
    host: mysqlConfig.host,
    port: mysqlConfig.port,
    user: mysqlConfig.user,
    password: mysqlConfig.password,
    database: mysqlConfig.database,
    connectionLimit: mysqlConfig.connectionLimit || 10,
    waitForConnections: true,
    queueLimit: 0,
    charset: 'utf8mb4',
  });
  await pool.query('SELECT 1');
  return pool;
}

export async function runInTransaction(pool, fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    try {
      await conn.rollback();
    } catch {
      // Ignore rollback errors
    }
    throw err;
  } finally {
    conn.release();
  }
}
