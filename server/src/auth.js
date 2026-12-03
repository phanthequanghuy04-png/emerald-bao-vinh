/**
 * Xác thực: bcrypt + JWT (bám đúng mẫu camping-shop server/src/auth.js).
 *
 * TÌNH TRẠNG DEMO: hash trong emerald.sql và dữ liệu mẫu là hash
 * PLACEHOLDER, KHÔNG phải hash thật — tài khoản mẫu tạm đăng nhập bằng
 * mật khẩu demo (xem DEMO_PASSWORD bên dưới). Tài khoản đăng ký mới QUA
 * API luôn được hash bcrypt thật bằng bcryptjs.
 *
 * Tài khoản admin thật: đặt ADMIN_EMAIL / ADMIN_PASSWORD trong biến môi
 * trường (vd trên Render) — server tự tạo/cập nhật tài khoản admin đó
 * bằng bcrypt khi khởi động (xem ensureAdminUser trong server.js).
 * KHÔNG hardcode mật khẩu admin thật trong repo.
 */
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PLACEHOLDER_HASH } = require('./seed');

// Mật khẩu demo cho 2 tài khoản mẫu (CHỈ DÙNG CHO DEMO, đổi bằng biến
// môi trường DEMO_PASSWORD khi cần; production phải xóa tài khoản mẫu
// hoặc đổi mật khẩu thật cho từng tài khoản).
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || '123456';
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-change-me-emerald-bao-vinh';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

function isRealBcryptHash(hash) {
  return (
    typeof hash === 'string' &&
    /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(hash) &&
    hash !== PLACEHOLDER_HASH
  );
}

async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

/**
 * Kiểm tra mật khẩu. Trả về { ok, demo } — demo=true nghĩa là đã dùng
 * mật khẩu demo vì hash trong DB chưa phải hash thật.
 */
async function checkPassword(password, hash) {
  if (isRealBcryptHash(hash)) {
    return { ok: await bcrypt.compare(password, hash), demo: false };
  }
  // Hash placeholder / chưa có hash thật: tạm chấp nhận mật khẩu demo.
  return { ok: password === DEMO_PASSWORD, demo: true };
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, phone: user.phone, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN },
  );
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

/** Middleware: yêu cầu Bearer token, gắn req.user. */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Chưa đăng nhập (thiếu token).' });
  }
  try {
    req.user = verifyToken(token);
    return next();
  } catch {
    return res.status(401).json({ error: 'Token không hợp lệ hoặc đã hết hạn.' });
  }
}

/** Middleware: chỉ admin (dùng sau requireAuth). */
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res
      .status(403)
      .json({ error: 'Chỉ tài khoản admin mới được xem/truy cập mục này.' });
  }
  return next();
}

module.exports = {
  DEMO_PASSWORD,
  hashPassword,
  checkPassword,
  signToken,
  requireAuth,
  requireAdmin,
};
