/**
 * Kết nối MySQL (DB `emerald`). Nếu kết nối thất bại (MySQL chưa được
 * cài/chạy), server KHÔNG crash mà chuyển sang chế độ FALLBACK: dùng
 * dữ liệu mẫu trong bộ nhớ (src/seed.js).
 * Xem trạng thái tại GET /api/health (trường `mode`).
 *
 * Bám đúng mẫu của dự án camping-shop (server/src/db.js).
 */
require('dotenv').config();
const mysql = require('mysql2/promise');

/**
 * Đọc cấu hình DB từ 2 dạng (ưu tiên DATABASE_URL khi có):
 * 1. DATABASE_URL=mysql://user:pass@host:port/db (TiDB Cloud hay cấp
 *    dạng chuỗi kết nối; thêm ?ssl=true vào cuối URL vì TiDB bắt buộc TLS).
 * 2. Từng biến DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME
 *    (+ DB_SSL=true để bật TLS).
 */
function parseDatabaseUrl(url) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'mysql:' && parsed.protocol !== 'mysql2:') {
    throw new Error('DATABASE_URL phải bắt đầu bằng mysql://');
  }
  return {
    host: parsed.hostname,
    port: Number(parsed.port || 3306),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: decodeURIComponent(parsed.pathname.replace(/^\//, '')),
    ssl: parsed.searchParams.get('ssl') === 'true',
  };
}

let urlConfig = null;
if (process.env.DATABASE_URL) {
  try {
    urlConfig = parseDatabaseUrl(process.env.DATABASE_URL);
  } catch (err) {
    console.error(
      `[db] DATABASE_URL không hợp lệ (${err.message}) — dùng biến DB_* thay thế.`,
    );
    urlConfig = null;
  }
}

const useSsl = urlConfig
  ? urlConfig.ssl
  : process.env.DB_SSL === 'true';

const config = {
  ...(urlConfig
    ? {
        host: urlConfig.host,
        port: urlConfig.port,
      }
    : process.env.DB_SOCKET_PATH
      ? { socketPath: process.env.DB_SOCKET_PATH }
      : {
          host: process.env.DB_HOST || '127.0.0.1',
          port: Number(process.env.DB_PORT || 3306),
        }),
  user: urlConfig
    ? urlConfig.user
    : process.env.DB_USER || 'root',
  password: urlConfig
    ? urlConfig.password
    : process.env.DB_PASSWORD || '',
  database: urlConfig
    ? urlConfig.database
    : process.env.DB_NAME || 'emerald',
  // Trả DATE/DATETIME về dạng chuỗi ('2026-12-20', '2026-12-03 05:10:54')
  // thay vì đối tượng Date — tránh lệch ngày khi serialize sang UTC.
  dateStrings: true,
  ...(useSsl ? { ssl: { rejectUnauthorized: true } } : {}),
  waitForConnections: true,
  connectionLimit: 10,
  connectTimeout: 10000,
};

let pool = null;
let available = false;
let lastError = null;
let initPromise = null;
// Thời điểm lần thử kết nối thất bại gần nhất (ms). Khi MySQL chết,
// initDb() thất bại sẽ thử lại 3 lần (~10s); cooldown 60s tránh việc
// mỗi request API lại phải chờ lại từ đầu (xem initDb bên dưới).
let lastFailAt = 0;
const FAIL_COOLDOWN_MS = 60000;

async function runInit(retries) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      pool = mysql.createPool(config);
      await pool.query('SELECT 1');
      available = true;
      lastError = null;
      console.log(
        `[db] MySQL OK — ${config.socketPath ? `socket ${config.socketPath}` : `${config.user}@${config.host}:${config.port}`}/${config.database}`,
      );
      return true;
    } catch (err) {
      available = false;
      lastError = err.message;
      pool = null;
      if (attempt < retries) {
        console.warn(
          `[db] Kết nối MySQL lần ${attempt}/${retries} thất bại (${err.message}) — thử lại sau 5s...`,
        );
        await new Promise((r) => setTimeout(r, 5000));
      } else {
        lastFailAt = Date.now();
        console.warn(
          `[db] MySQL chưa kết nối được (${err.message}). ` +
            'Chạy ở chế độ FALLBACK (dữ liệu mẫu trong bộ nhớ). ' +
            'Cài/import xong MySQL thì khởi động lại server để dùng DB thật.',
        );
      }
    }
  }
  return available;
}

function initDb(retries = 3) {
  if (initPromise) return initPromise;
  // Cooldown 60s sau lần thất bại gần nhất: trả về false ngay thay vì
  // thử lại 3 lần (~10s) cho mỗi request — middleware ensureDb trong
  // src/app.js gọi initDb() trên mọi request API khi đang fallback.
  if (!available && lastFailAt && Date.now() - lastFailAt < FAIL_COOLDOWN_MS) {
    return Promise.resolve(false);
  }
  initPromise = runInit(retries).then((ok) => {
    if (!ok) initPromise = null;
    return ok;
  });
  return initPromise;
}

function isAvailable() {
  return available;
}

function getPool() {
  return pool;
}

function getLastError() {
  return lastError;
}

/** Chạy query khi DB sẵn sàng; ném lỗi khi đang ở chế độ fallback. */
async function query(sql, params = []) {
  if (!pool) throw new Error('MySQL chưa khả dụng (chế độ fallback)');
  const [rows] = await pool.execute(sql, params);
  return rows;
}

module.exports = { initDb, isAvailable, getLastError, query, getPool };
