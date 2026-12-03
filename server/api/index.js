/**
 * Entry serverless cho Vercel: export trực tiếp app Express.
 * Vercel map file này thành function tại /api/index; vercel.json
 * rewrite mọi /api/* về đây. Kết nối DB được khởi động nền ngay khi
 * module load; middleware ensureDb trong src/app.js chờ tối đa 8s
 * cho lần kết nối đầu trước khi trả lời (tránh báo fallback oan).
 */
const db = require('../src/db');
const app = require('../src/app');

// Khởi động nối DB ngay khi function cold start (không await —
// request đầu tiên sẽ chờ qua middleware ensureDb nếu cần).
db.initDb();

// Tao/cap nhat tai khoan admin that tu ADMIN_EMAIL / ADMIN_PASSWORD
// (chay nen, catch loi, khong chan request — giong server.js nhung
// khong await de function serverless khong bi treo khi DB cham).
// Chi chay khi co ADMIN_PASSWORD; khong co thi dung tai khoan mau.
db.initDb().then(() => {
  app.ensureAdminUser().catch((err) => {
    console.warn(`[api] Không tạo được tài khoản admin từ biến môi trường (${err.message}) — dùng tài khoản mẫu.`);
  });
}).catch(() => {
  // DB chua len: bo qua, request sau se thu lai qua ensureDb.
});

module.exports = app;
