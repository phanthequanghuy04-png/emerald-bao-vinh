/**
 * Emerald Bao Vinh — Backend API, chế độ server dài hạn (node server.js).
 *
 * Toàn bộ app Express nằm trong src/app.js; file này chỉ khởi động
 * server HTTP sau khi nối DB. Trên Vercel serverless thì entry là
 * api/index.js (không dùng file này).
 * Bám đúng mẫu camping-shop server/server.js.
 */
require('dotenv').config();
const app = require('./src/app');
const db = require('./src/db');

const PORT = Number(process.env.PORT || 3001);

async function start() {
  await db.initDb();
  // Tài khoản admin thật từ biến môi trường ADMIN_EMAIL / ADMIN_PASSWORD
  // (chỉ tạo/cập nhật khi có ADMIN_PASSWORD — xem src/app.js).
  try {
    const adminId = await app.ensureAdminUser();
    if (adminId) console.log('[api] Tài khoản admin đã sẵn sàng (từ ADMIN_EMAIL/ADMIN_PASSWORD).');
  } catch (err) {
    console.warn(`[api] Không tạo được tài khoản admin từ biến môi trường (${err.message}) — dùng tài khoản mẫu.`);
  }
  app.listen(PORT, () => {
    console.log(`[api] Emerald Bao Vinh API chạy tại http://localhost:${PORT}`);
    console.log(`[api] Chế độ: ${db.isAvailable() ? 'mysql' : 'fallback'}`);
    console.log(`[api] Kiểm tra: curl http://localhost:${PORT}/api/health`);
  });
}

start();
