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

// Tao/cap nhat tai khoan admin that tu ADMIN_EMAIL / ADMIN_PASSWORD.
// Chay nen khi function cold start (khong chan request); tu thu lai
// nhieu lan vi TiDB free tier hay timeout (ETIMEDOUT) luc cold start.
// Chi chay khi co ADMIN_PASSWORD; khong co thi dung tai khoan mau.
// (Route dang nhap cung cho dong bo xong truoc khi kiem tra mat khau,
// dung chung mot promise nen chi dong bo mot lan.)
app.ensureAdminSynced();

module.exports = app;
