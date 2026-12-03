/**
 * Emerald Bao Vinh — Backend API (Node.js + Express).
 *
 * Nối web tĩnh Emerald (index.html) với DB MySQL `emerald`
 * (5 bảng trong emerald.sql). Khi MySQL chưa chạy được, server tự
 * chuyển sang chế độ FALLBACK dùng dữ liệu mẫu trong bộ nhớ (src/seed.js)
 * để frontend vẫn gọi API được — xem GET /api/health (trường `mode`).
 * Bám đúng kiến trúc dự án camping-shop (server/src/app.js).
 *
 * Chạy:  npm install && cp .env.example .env && npm start   (cổng 3001)
 *
 * KHÔNG có thứ của shop bán hàng: không giỏ hàng, không mua ngay,
 * không đánh giá sản phẩm, không mã giảm giá. Chỉ có tài khoản,
 * lô đất, booking giữ chỗ (50 triệu, CK 2%) và lịch xem đất.
 *
 * Endpoints:
 *   GET  /api/health
 *   GET  /api/lots?q=&group=LK05|LK13&status=
 *   GET  /api/lots/:code
 *   POST /api/auth/register   { name, phone, email, password, address?, dob?, need?, lot? }
 *   POST /api/auth/login      { identifier (email hoặc SĐT/tên đăng nhập), password }
 *   GET  /api/auth/me         (Bearer JWT)
 *   POST /api/auth/change-password  { current_password, new_password } (Bearer JWT)
 *   POST /api/site-visits     { need?, lot?, date?, time?, msg? } (Bearer JWT)
 *   GET  /api/site-visits/mine  (Bearer JWT)
 *   PATCH /api/site-visits/:id  { date?, time?, lot?, need?, msg?, status? } (Bearer JWT, chỉ lịch của mình)
 *   POST /api/bookings       { lot_code?, customer_name?, phone?, email?, note? } (Bearer JWT)
 *   GET  /api/bookings/mine  (Bearer JWT)
 *   GET  /api/bookings/:code (Bearer JWT, chỉ booking của mình hoặc admin)
 *   GET  /api/admin/stats    (Bearer JWT, role admin)
 *   GET  /api/admin/users    (Bearer JWT, role admin)
 *   PATCH /api/admin/users/:id  { role?, locked? } (Bearer JWT, role admin)
 *   DELETE /api/admin/users/:id (Bearer JWT, role admin)
 *   GET  /api/admin/site-visits?q=&status=&date=  (Bearer JWT, role admin)
 *   PATCH /api/admin/site-visits/:id  { date?, time?, status?, admin_note? } (Bearer JWT, role admin)
 *   GET  /api/admin/bookings (Bearer JWT, role admin)
 *   PATCH /api/admin/bookings/:id  { status?, admin_note? } (Bearer JWT, role admin)
 *   GET  /api/admin/lots    (Bearer JWT, role admin)
 *   POST /api/admin/lots    (Bearer JWT, role admin)
 *   PATCH /api/admin/lots/:id  (Bearer JWT, role admin)
 *   DELETE /api/admin/lots/:id (Bearer JWT, role admin)
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db');
const { MemoryStore } = require('./store');
const { applyLotFilters, publicUser } = require('./utils');
const {
  hashPassword,
  checkPassword,
  signToken,
  requireAuth,
  requireAdmin,
} = require('./auth');

const store = new MemoryStore();
const app = express();

app.use(cors());
app.use(express.json({ limit: '3mb' }));

// API luôn trả dữ liệu mới nhất (tránh cache phản hồi GET cũ sau khi
// admin sửa trạng thái) — no-store, giống camping.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// Serverless (Vercel): kết nối DB được khởi động nền khi module load;
// request đầu tiên chờ tối đa 8s để biết DB có lên được không.
function ensureDb(req, res, next) {
  if (db.isAvailable()) return next();
  Promise.race([
    db.initDb(),
    new Promise((resolve) => setTimeout(resolve, 8000)),
  ]).then(() => next());
}
app.use('/api', ensureDb);

// --- Helpers ---------------------------------------------------------------

function mode() {
  return db.isAvailable() ? 'mysql' : 'fallback';
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function isValidPhone(phone) {
  return /^\d{10}$/.test(String(phone || '').replace(/[\s-]/g, ''));
}

/** DECIMAL từ mysql2 trả về dạng string — ép các trường tiền về number. */
function numOrNull(v) {
  return v === null || v === undefined ? null : Number(v);
}

function normalizeLot(lot) {
  if (!lot) return null;
  return {
    ...lot,
    area_min: numOrNull(lot.area_min),
    area_max: numOrNull(lot.area_max),
    build_area: numOrNull(lot.build_area),
  };
}

function normalizeBooking(b) {
  if (!b) return null;
  return {
    ...b,
    amount: Number(b.amount),
    discount_percent: Number(b.discount_percent),
    discount_amount: numOrNull(b.discount_amount),
  };
}

function normalizePayment(p) {
  if (!p) return null;
  return { ...p, amount: Number(p.amount) };
}

// --- Lots ------------------------------------------------------------------

async function fetchLots() {
  if (db.isAvailable()) {
    const rows = await db.query(
      'SELECT id, code, `group`, area_min, area_max, build_area, floors, direction, status, description, created_at, updated_at FROM lots ORDER BY id ASC',
    );
    return rows.map(normalizeLot);
  }
  return store.getLots();
}

async function fetchLotByCode(code) {
  if (db.isAvailable()) {
    const rows = await db.query(
      'SELECT id, code, `group`, area_min, area_max, build_area, floors, direction, status, description, created_at, updated_at FROM lots WHERE code = ?',
      [code],
    );
    return rows[0] ? normalizeLot(rows[0]) : null;
  }
  return store.getLotByCode(code);
}

async function fetchLotById(id) {
  if (db.isAvailable()) {
    const rows = await db.query(
      'SELECT id, code, `group`, area_min, area_max, build_area, floors, direction, status, description, created_at, updated_at FROM lots WHERE id = ?',
      [id],
    );
    return rows[0] ? normalizeLot(rows[0]) : null;
  }
  return store.getLotById(id);
}

// --- Users -----------------------------------------------------------------

async function fetchUserByIdentifier(identifier) {
  const idn = String(identifier || '').trim();
  if (!idn) return null;
  if (db.isAvailable()) {
    if (idn.indexOf('@') >= 0) {
      const rows = await db.query('SELECT * FROM users WHERE email = ?', [idn.toLowerCase()]);
      return rows[0] || null;
    }
    const rows = await db.query('SELECT * FROM users WHERE phone = ?', [idn.replace(/[\s.]/g, '')]);
    return rows[0] || null;
  }
  if (idn.indexOf('@') >= 0) return store.findUserByEmail(idn);
  return store.findUserByPhone(idn);
}

async function fetchUserById(id) {
  if (db.isAvailable()) {
    const rows = await db.query('SELECT * FROM users WHERE id = ?', [id]);
    return rows[0] || null;
  }
  return store.findUserById(id);
}

/**
 * Tài khoản admin thật từ biến môi trường ADMIN_EMAIL / ADMIN_PASSWORD.
 * Chạy khi server khởi động (xem server.js): nếu có ADMIN_PASSWORD thì
 * tạo mới (hoặc cập nhật hash + vai trò cho) tài khoản admin bằng bcrypt.
 * Không đặt thì dùng tài khoản mẫu (mật khẩu demo) như camping.
 */
async function ensureAdminUser() {
  const email = (process.env.ADMIN_EMAIL || 'admin@emeraldbaovinh.vn').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!password) return null;
  const password_hash = await hashPassword(password);
  if (db.isAvailable()) {
    const rows = await db.query('SELECT id FROM users WHERE email = ? OR phone = ?', [email, 'admin']);
    if (rows[0]) {
      await db.query(
        'UPDATE users SET name = ?, email = ?, password_hash = ?, role = ? WHERE id = ?',
        ['Quản trị viên', email, password_hash, 'admin', rows[0].id],
      );
      return rows[0].id;
    }
    const result = await db.query(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      ['Quản trị viên', email, 'admin', password_hash, 'admin'],
    );
    return result.insertId;
  }
  const existing = store.findUserByEmail(email) || store.findUserByPhone('admin');
  if (existing) {
    store.updateUser(existing.id, { name: 'Quản trị viên', email, password_hash, role: 'admin' });
    return existing.id;
  }
  const created = store.createUser({ name: 'Quản trị viên', email, phone: 'admin', password_hash });
  store.updateUser(created.id, { role: 'admin' });
  return created.id;
}

// --- Health / lô đất --------------------------------------------------------

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    mode: mode(),
    db: db.isAvailable(),
    db_error: db.isAvailable() ? null : db.getLastError(),
    note:
      mode() === 'fallback'
        ? 'MySQL chưa kết nối được — API đang dùng dữ liệu mẫu trong bộ nhớ (emerald.sql).'
        : 'Đang dùng DB MySQL `emerald` thật.',
  });
});

app.get('/api/lots', async (req, res) => {
  try {
    const all = await fetchLots();
    const data = applyLotFilters(all, {
      q: req.query.q,
      group: req.query.group,
      status: req.query.status,
    });
    res.json({ data, total: data.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/lots/:code', async (req, res) => {
  try {
    const lot = await fetchLotByCode(String(req.params.code).toUpperCase());
    if (!lot) return res.status(404).json({ error: 'Không tìm thấy lô đất.' });
    return res.json({ data: lot });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// --- Auth ------------------------------------------------------------------

app.post('/api/auth/register', async (req, res) => {
  const { name, email, phone, password, address, dob, need, lot } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Vui lòng nhập họ tên.' });
  }
  if (!isValidPhone(phone)) {
    return res.status(400).json({ error: 'Số điện thoại phải có đúng 10 chữ số.' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Email không hợp lệ.' });
  }
  if (!password || String(password).length < 6) {
    return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 6 ký tự.' });
  }
  try {
    const cleanPhone = String(phone).replace(/[\s-]/g, '');
    const cleanEmail = String(email).trim().toLowerCase();
    const byPhone = await fetchUserByIdentifier(cleanPhone);
    if (byPhone) {
      return res.status(409).json({ error: 'Số điện thoại này đã có tài khoản — hãy đăng nhập.' });
    }
    const byEmail = await fetchUserByIdentifier(cleanEmail);
    if (byEmail) {
      return res.status(409).json({ error: 'Email này đã được đăng ký. Vui lòng dùng email khác hoặc đăng nhập.' });
    }
    // Tài khoản đăng ký qua API luôn được hash bcrypt thật.
    const password_hash = await hashPassword(String(password));
    let user;
    if (db.isAvailable()) {
      const result = await db.query(
        'INSERT INTO users (name, email, phone, password_hash, role, address, dob, need, lot) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [String(name).trim(), cleanEmail, cleanPhone, password_hash, 'user', address || null, dob || null, need || null, lot || null],
      );
      user = {
        id: result.insertId,
        name: String(name).trim(),
        email: cleanEmail,
        phone: cleanPhone,
        role: 'user',
        address: address || null,
        dob: dob || null,
        need: need || null,
        lot: lot || null,
        locked: 0,
      };
    } else {
      user = publicUser(
        store.createUser({
          name: String(name).trim(),
          email: cleanEmail,
          phone: cleanPhone,
          password_hash,
          address: address || null,
          dob: dob || null,
          need: need || null,
          lot: lot || null,
        }),
      );
    }
    return res.status(201).json({
      data: { user, token: signToken(user) },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { identifier, email, password } = req.body || {};
  // Chấp nhận cả `identifier` (email hoặc SĐT/tên đăng nhập như web
  // hiện tại) lẫn `email` (tương thích client cũ của camping).
  const idn = String(identifier ?? email ?? '').trim();
  if (!idn || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ tài khoản và mật khẩu.' });
  }
  try {
    const user = await fetchUserByIdentifier(idn);
    if (!user) {
      return res.status(401).json({ error: 'Sai tên đăng nhập hoặc mật khẩu. Vui lòng thử lại.' });
    }
    if (user.locked) {
      return res.status(403).json({ error: 'Tài khoản này đã bị khóa. Vui lòng liên hệ Em Hà 0935 059 036 để được mở lại.' });
    }
    const { ok, demo } = await checkPassword(String(password), user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: 'Sai tên đăng nhập hoặc mật khẩu. Vui lòng thử lại.' });
    }
    const pub = publicUser(user);
    return res.json({
      data: { user: pub, token: signToken(pub) },
      demo,
      warning: demo
        ? 'Tài khoản mẫu đang dùng mật khẩu demo vì mật khẩu mẫu trong DB chưa phải hash bcrypt thật.'
        : undefined,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
  try {
    const user = await fetchUserById(Number(req.user.id));
    if (!user) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    return res.json({ data: publicUser(user) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/change-password', requireAuth, async (req, res) => {
  const { current_password, new_password } = req.body || {};
  if (!new_password || String(new_password).length < 6) {
    return res.status(400).json({ error: 'Mật khẩu mới cần ít nhất 6 ký tự.' });
  }
  try {
    const user = await fetchUserById(Number(req.user.id));
    if (!user) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    const { ok } = await checkPassword(String(current_password || ''), user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Mật khẩu hiện tại chưa đúng.' });
    const password_hash = await hashPassword(String(new_password));
    if (db.isAvailable()) {
      await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash, user.id]);
    } else {
      store.updateUser(user.id, { password_hash });
    }
    return res.json({ data: { changed: true } });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// --- Lịch xem đất (site visits) --------------------------------------------
// Trạng thái trong DB: 'pending' (Chờ xác nhận) | 'confirmed' (Đã xác nhận)
// | 'cancelled' (Đã hủy). Frontend map sang nhãn tiếng Việt khi hiển thị.
const VISIT_STATUSES = ['pending', 'confirmed', 'cancelled'];

function toVisitStatus(vn) {
  if (vn === 'Đã xác nhận') return 'confirmed';
  if (vn === 'Đã hủy') return 'cancelled';
  return 'pending';
}

app.post('/api/site-visits', requireAuth, async (req, res) => {
  const body = req.body || {};
  const userId = Number(req.user?.id ?? NaN);
  try {
    const me = await fetchUserById(userId);
    const customer_name = String(body.customer_name || me?.name || '').trim();
    const phone = String(body.phone || me?.phone || '').replace(/[\s-]/g, '');
    if (!customer_name) return res.status(400).json({ error: 'Vui lòng nhập họ tên.' });
    if (!isValidPhone(phone) && phone !== 'admin') {
      return res.status(400).json({ error: 'Số điện thoại phải có đúng 10 chữ số.' });
    }
    const data = {
      user_id: Number.isInteger(userId) && userId > 0 ? userId : null,
      customer_name,
      phone,
      email: body.email || me?.email || null,
      need: body.need || 'Đặt lịch xem đất',
      lot: body.lot || 'Chưa chọn lô cụ thể',
      visit_date: body.date || body.visit_date || null,
      visit_time: body.time || body.visit_time || null,
      message: body.msg || body.message || null,
    };
    let visit;
    if (db.isAvailable()) {
      const result = await db.query(
        'INSERT INTO site_visits (user_id, customer_name, phone, email, need, lot, visit_date, visit_time, message, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [data.user_id, data.customer_name, data.phone, data.email, data.need, data.lot, data.visit_date, data.visit_time, data.message, 'pending'],
      );
      const rows = await db.query('SELECT * FROM site_visits WHERE id = ?', [result.insertId]);
      visit = rows[0];
    } else {
      visit = store.createSiteVisit(data);
    }
    return res.status(201).json({ data: visit });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/site-visits/mine', requireAuth, async (req, res) => {
  try {
    const userId = Number(req.user.id);
    let list;
    if (db.isAvailable()) {
      list = await db.query('SELECT * FROM site_visits WHERE user_id = ? ORDER BY id DESC', [userId]);
    } else {
      list = store.getSiteVisitsByUser(userId);
    }
    return res.json({ data: list, total: list.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/site-visits/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body || {};
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'id lịch hẹn không hợp lệ.' });
  try {
    const userId = Number(req.user.id);
    let visit;
    if (db.isAvailable()) {
      const rows = await db.query('SELECT * FROM site_visits WHERE id = ?', [id]);
      visit = rows[0] || null;
    } else {
      visit = store.getAllSiteVisits().find((v) => v.id === id) || null;
    }
    if (!visit) return res.status(404).json({ error: 'Không tìm thấy lịch hẹn.' });
    if (visit.user_id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Bạn chỉ được sửa lịch hẹn của chính mình.' });
    }
    const patch = {};
    if (body.date !== undefined || body.visit_date !== undefined) patch.visit_date = body.date ?? body.visit_date ?? null;
    if (body.time !== undefined || body.visit_time !== undefined) patch.visit_time = body.time ?? body.visit_time ?? null;
    if (body.lot !== undefined) patch.lot = body.lot;
    if (body.need !== undefined) patch.need = body.need;
    if (body.msg !== undefined || body.message !== undefined) patch.message = body.msg ?? body.message ?? null;
    if (body.status !== undefined) {
      const st = VISIT_STATUSES.includes(body.status) ? body.status : toVisitStatus(body.status);
      patch.status = st;
    }
    // Khách đổi ngày/giờ của lịch đã xác nhận thì lịch về chờ xác nhận lại.
    if (req.user.role !== 'admin' && (patch.visit_date !== undefined || patch.visit_time !== undefined) && visit.status === 'confirmed' && !patch.status) {
      patch.status = 'pending';
    }
    if (db.isAvailable()) {
      const sets = [];
      const params = [];
      for (const [k, v] of Object.entries(patch)) {
        sets.push(`\`${k}\` = ?`);
        params.push(v);
      }
      if (sets.length) {
        params.push(id);
        await db.query(`UPDATE site_visits SET ${sets.join(', ')} WHERE id = ?`, params);
      }
      const rows = await db.query('SELECT * FROM site_visits WHERE id = ?', [id]);
      return res.json({ data: rows[0] });
    }
    return res.json({ data: store.updateSiteVisit(id, patch) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// --- Booking giữ chỗ (cọc 50 triệu, CK 2%) ----------------------------------
// Trạng thái: 'pending' (Chờ xác nhận) | 'confirmed' (Đã xác nhận)
// | 'cancelled' (Đã hủy) | 'completed' (Hoàn tất).
const BOOKING_STATUSES = ['pending', 'confirmed', 'cancelled', 'completed'];
const BOOKING_DEPOSIT = 50000000;
const BOOKING_DISCOUNT_PERCENT = 2.0;

function toBookingStatus(vn) {
  if (vn === 'Đã xác nhận') return 'confirmed';
  if (vn === 'Đã hủy') return 'cancelled';
  if (vn === 'Hoàn tất') return 'completed';
  return 'pending';
}

async function setLotStatusForBooking(lotId, status) {
  if (!lotId) return;
  if (db.isAvailable()) {
    await db.query('UPDATE lots SET status = ? WHERE id = ?', [status, lotId]);
  } else {
    store.updateLot(lotId, { status });
  }
}

app.post('/api/bookings', requireAuth, async (req, res) => {
  const body = req.body || {};
  const userId = Number(req.user?.id ?? NaN);
  try {
    const me = await fetchUserById(userId);
    const customer_name = String(body.customer_name || me?.name || '').trim();
    const phone = String(body.phone || me?.phone || '').replace(/[\s-]/g, '');
    if (!customer_name) return res.status(400).json({ error: 'Vui lòng nhập họ tên.' });
    if (!isValidPhone(phone) && phone !== 'admin') {
      return res.status(400).json({ error: 'Số điện thoại phải có đúng 10 chữ số.' });
    }
    let lot = null;
    if (body.lot_code) lot = await fetchLotByCode(String(body.lot_code).toUpperCase());
    else if (body.lot_id) lot = await fetchLotById(Number(body.lot_id));
    if (body.lot_code && !lot) return res.status(404).json({ error: 'Không tìm thấy lô đất.' });
    if (lot && lot.status === 'sold') {
      return res.status(400).json({ error: `Lô ${lot.code} đã bán — vui lòng chọn lô khác.` });
    }
    // Chiết khấu 2% tính trên giá căn (khách hỏi giá qua Em Hà);
    // web và DB không lưu giá căn nên discount_amount luôn để NULL,
    // chỉ tính ra số tiền khi đã biết giá căn thật.
    const discount_amount = null;
    const data = {
      user_id: Number.isInteger(userId) && userId > 0 ? userId : null,
      lot_id: lot ? lot.id : null,
      customer_name,
      phone,
      email: body.email || me?.email || null,
      discount_amount,
      note: body.note || null,
    };
    let booking;
    if (db.isAvailable()) {
      const pool = db.getPool();
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const [bkResult] = await conn.execute(
          'INSERT INTO bookings (user_id, lot_id, customer_name, phone, email, amount, discount_percent, discount_amount, status, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [data.user_id, data.lot_id, data.customer_name, data.phone, data.email, BOOKING_DEPOSIT, BOOKING_DISCOUNT_PERCENT, data.discount_amount, 'pending', data.note],
        );
        const bookingId = bkResult.insertId;
        const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const code = `EBV-${ymd}-${String(bookingId).padStart(4, '0')}`;
        await conn.execute('UPDATE bookings SET code = ? WHERE id = ?', [code, bookingId]);
        await conn.execute(
          'INSERT INTO payments (booking_id, method, amount, status, note) VALUES (?, ?, ?, ?, ?)',
          [bookingId, 'bank_transfer', BOOKING_DEPOSIT, 'unpaid', 'Cọc giữ chỗ 50 triệu — chuyển khoản (VietQR) cho Em Hà, hotline 0935 059 036.'],
        );
        await conn.commit();
        const rows = await db.query('SELECT * FROM bookings WHERE id = ?', [bookingId]);
        booking = normalizeBooking(rows[0]);
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    } else {
      booking = normalizeBooking(store.createBooking(data));
      store.createPayment({ booking_id: booking.id, method: 'bank_transfer', amount: BOOKING_DEPOSIT, status: 'unpaid', note: 'Cọc giữ chỗ 50 triệu — chuyển khoản (VietQR) cho Em Hà, hotline 0935 059 036.' });
    }
    return res.status(201).json({ data: booking });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/bookings/mine', requireAuth, async (req, res) => {
  try {
    const userId = Number(req.user.id);
    let list;
    if (db.isAvailable()) {
      const rows = await db.query('SELECT * FROM bookings WHERE user_id = ? ORDER BY id DESC', [userId]);
      list = rows.map(normalizeBooking);
    } else {
      list = store.getBookingsByUser(userId).map(normalizeBooking);
    }
    return res.json({ data: list, total: list.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/bookings/:code', requireAuth, async (req, res) => {
  try {
    const code = String(req.params.code).toUpperCase();
    let booking;
    if (db.isAvailable()) {
      const rows = await db.query('SELECT * FROM bookings WHERE code = ?', [code]);
      booking = rows[0] ? normalizeBooking(rows[0]) : null;
    } else {
      booking = store.getAllBookings().map(normalizeBooking).find((b) => b.code === code) || null;
    }
    if (!booking) return res.status(404).json({ error: 'Không tìm thấy booking.' });
    if (booking.user_id !== Number(req.user.id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Bạn chỉ được xem booking của chính mình.' });
    }
    return res.json({ data: booking });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// --- Admin -------------------------------------------------------------------

app.get('/api/admin/stats', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (db.isAvailable()) {
      const [[u]] = [await db.query('SELECT COUNT(*) AS c FROM users')];
      const visits = await db.query('SELECT status, COUNT(*) AS c FROM site_visits GROUP BY status');
      const bookings = await db.query('SELECT status, COUNT(*) AS c FROM bookings GROUP BY status');
      const lots = await db.query('SELECT status, COUNT(*) AS c FROM lots GROUP BY status');
      const byStatus = (rows) => {
        const out = { pending: 0, confirmed: 0, cancelled: 0, completed: 0 };
        rows.forEach((r) => { out[r.status] = Number(r.c); });
        return out;
      };
      const lotsByStatus = {};
      lots.forEach((r) => { lotsByStatus[r.status] = Number(r.c); });
      return res.json({
        data: {
          users: Number(u.c),
          site_visits: byStatus(visits),
          bookings: byStatus(bookings),
          lots: lotsByStatus,
        },
      });
    }
    const countBy = (list) => {
      const out = { pending: 0, confirmed: 0, cancelled: 0, completed: 0 };
      list.forEach((x) => { if (out[x.status] !== undefined) out[x.status] += 1; });
      return out;
    };
    const lotsByStatus = {};
    store.getLots().forEach((l) => { lotsByStatus[l.status] = (lotsByStatus[l.status] || 0) + 1; });
    return res.json({
      data: {
        users: store.getUsers().length,
        site_visits: countBy(store.getAllSiteVisits()),
        bookings: countBy(store.getAllBookings()),
        lots: lotsByStatus,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/users', requireAuth, requireAdmin, async (req, res) => {
  try {
    let list;
    if (db.isAvailable()) {
      const rows = await db.query('SELECT id, name, email, phone, role, address, dob, need, lot, locked, created_at FROM users ORDER BY id ASC');
      list = rows;
    } else {
      list = store.getUsers().map(publicUser);
    }
    const q = String(req.query.q || '').trim().toLowerCase();
    if (q) {
      list = list.filter((u) => `${u.name} ${u.phone} ${u.email || ''} ${u.address || ''} ${u.need || ''} ${u.lot || ''}`.toLowerCase().includes(q));
    }
    if (req.query.role) list = list.filter((u) => u.role === req.query.role);
    return res.json({ data: list, total: list.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/users/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body || {};
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'id tài khoản không hợp lệ.' });
  try {
    const target = await fetchUserById(id);
    if (!target) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    // Tài khoản admin gốc (phone 'admin') không đổi vai trò/khóa/xóa.
    if (target.phone === 'admin' && (body.role !== undefined || body.locked !== undefined)) {
      return res.status(400).json({ error: 'Tài khoản admin gốc không thể đổi vai trò hay khóa.' });
    }
    if (target.id === Number(req.user.id) && (body.locked === true || body.locked === 1)) {
      return res.status(400).json({ error: 'Không thể khóa chính tài khoản đang đăng nhập.' });
    }
    const patch = {};
    if (body.role !== undefined) {
      if (!['user', 'admin'].includes(body.role)) return res.status(400).json({ error: 'Vai trò phải là user hoặc admin.' });
      patch.role = body.role;
    }
    if (body.locked !== undefined) patch.locked = body.locked ? 1 : 0;
    if (body.name !== undefined) patch.name = String(body.name).trim();
    if (body.need !== undefined) patch.need = body.need;
    if (body.lot !== undefined) patch.lot = body.lot;
    if (db.isAvailable()) {
      const sets = [];
      const params = [];
      for (const [k, v] of Object.entries(patch)) {
        sets.push(`\`${k}\` = ?`);
        params.push(v);
      }
      if (sets.length) {
        params.push(id);
        await db.query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, params);
      }
      const updated = await fetchUserById(id);
      return res.json({ data: publicUser(updated) });
    }
    return res.json({ data: publicUser(store.updateUser(id, patch)) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/users/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'id tài khoản không hợp lệ.' });
  try {
    const target = await fetchUserById(id);
    if (!target) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    if (target.phone === 'admin') {
      return res.status(400).json({ error: 'Tài khoản admin gốc không thể xóa.' });
    }
    if (target.id === Number(req.user.id)) {
      return res.status(400).json({ error: 'Không thể xóa chính tài khoản đang đăng nhập.' });
    }
    if (db.isAvailable()) {
      await db.query('DELETE FROM users WHERE id = ?', [id]);
    } else {
      store.deleteUser(id);
    }
    return res.json({ data: { deleted: true } });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/site-visits', requireAuth, requireAdmin, async (req, res) => {
  try {
    let list;
    if (db.isAvailable()) {
      list = await db.query('SELECT * FROM site_visits ORDER BY id DESC');
    } else {
      list = store.getAllSiteVisits();
    }
    const q = String(req.query.q || '').trim().toLowerCase();
    if (q) {
      list = list.filter((v) => `${v.customer_name} ${v.phone} ${v.email || ''} ${v.lot || ''} ${v.need}`.toLowerCase().includes(q));
    }
    if (req.query.status) list = list.filter((v) => v.status === req.query.status);
    if (req.query.date) list = list.filter((v) => v.visit_date === req.query.date);
    return res.json({ data: list, total: list.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/site-visits/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body || {};
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'id lịch hẹn không hợp lệ.' });
  try {
    const patch = {};
    if (body.date !== undefined || body.visit_date !== undefined) patch.visit_date = body.date ?? body.visit_date ?? null;
    if (body.time !== undefined || body.visit_time !== undefined) patch.visit_time = body.time ?? body.visit_time ?? null;
    if (body.admin_note !== undefined) patch.admin_note = body.admin_note;
    if (body.status !== undefined) {
      const st = VISIT_STATUSES.includes(body.status) ? body.status : toVisitStatus(body.status);
      patch.status = st;
    }
    if (db.isAvailable()) {
      const sets = [];
      const params = [];
      for (const [k, v] of Object.entries(patch)) {
        sets.push(`\`${k}\` = ?`);
        params.push(v);
      }
      if (sets.length) {
        params.push(id);
        await db.query(`UPDATE site_visits SET ${sets.join(', ')} WHERE id = ?`, params);
      }
      const rows = await db.query('SELECT * FROM site_visits WHERE id = ?', [id]);
      if (!rows[0]) return res.status(404).json({ error: 'Không tìm thấy lịch hẹn.' });
      return res.json({ data: rows[0] });
    }
    const updated = store.updateSiteVisit(id, patch);
    if (!updated) return res.status(404).json({ error: 'Không tìm thấy lịch hẹn.' });
    return res.json({ data: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/bookings', requireAuth, requireAdmin, async (req, res) => {
  try {
    let list;
    if (db.isAvailable()) {
      const rows = await db.query('SELECT * FROM bookings ORDER BY id DESC');
      list = rows.map(normalizeBooking);
    } else {
      list = store.getAllBookings().map(normalizeBooking);
    }
    const q = String(req.query.q || '').trim().toLowerCase();
    if (q) {
      list = list.filter((b) => `${b.code} ${b.customer_name} ${b.phone} ${b.email || ''}`.toLowerCase().includes(q));
    }
    if (req.query.status) list = list.filter((b) => b.status === req.query.status);
    return res.json({ data: list, total: list.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/bookings/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body || {};
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'id booking không hợp lệ.' });
  try {
    let booking;
    if (db.isAvailable()) {
      const rows = await db.query('SELECT * FROM bookings WHERE id = ?', [id]);
      booking = rows[0] ? normalizeBooking(rows[0]) : null;
    } else {
      booking = store.getAllBookings().map(normalizeBooking).find((b) => b.id === id) || null;
    }
    if (!booking) return res.status(404).json({ error: 'Không tìm thấy booking.' });
    const patch = {};
    if (body.status !== undefined) {
      const st = BOOKING_STATUSES.includes(body.status) ? body.status : toBookingStatus(body.status);
      patch.status = st;
    }
    if (body.admin_note !== undefined) patch.admin_note = body.admin_note;
    if (db.isAvailable()) {
      const sets = [];
      const params = [];
      for (const [k, v] of Object.entries(patch)) {
        sets.push(`\`${k}\` = ?`);
        params.push(v);
      }
      if (sets.length) {
        params.push(id);
        await db.query(`UPDATE bookings SET ${sets.join(', ')} WHERE id = ?`, params);
      }
      const rows = await db.query('SELECT * FROM bookings WHERE id = ?', [id]);
      booking = normalizeBooking(rows[0]);
    } else {
      booking = normalizeBooking(store.updateBooking(id, patch));
    }
    // Đồng bộ trạng thái lô: xác nhận booking -> lô giữ chỗ; hủy -> trả lô về còn trống.
    if (patch.status === 'confirmed' && booking.lot_id) {
      await setLotStatusForBooking(booking.lot_id, 'reserved');
    } else if (patch.status === 'cancelled' && booking.lot_id) {
      let stillHeld = false;
      if (db.isAvailable()) {
        const rows = await db.query(
          "SELECT COUNT(*) AS c FROM bookings WHERE lot_id = ? AND status IN ('confirmed', 'pending') AND id <> ?",
          [booking.lot_id, id],
        );
        stillHeld = Number(rows[0].c) > 0;
      } else {
        stillHeld = store.getAllBookings().some((b) => b.lot_id === booking.lot_id && b.id !== id && (b.status === 'confirmed' || b.status === 'pending'));
      }
      if (!stillHeld) await setLotStatusForBooking(booking.lot_id, 'available');
    }
    return res.json({ data: booking });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/lots', requireAuth, requireAdmin, async (req, res) => {
  try {
    res.json({ data: await fetchLots() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/lots', requireAuth, requireAdmin, async (req, res) => {
  const body = req.body || {};
  if (!body.code || !String(body.code).trim()) {
    return res.status(400).json({ error: 'Vui lòng nhập mã lô (vd LK05-07).' });
  }
  try {
    const code = String(body.code).trim().toUpperCase();
    const existing = await fetchLotByCode(code);
    if (existing) return res.status(409).json({ error: `Lô ${code} đã tồn tại.` });
    const data = {
      code,
      group: body.group || code.slice(0, 4),
      area_min: body.area_min ?? null,
      area_max: body.area_max ?? null,
      build_area: body.build_area ?? null,
      floors: body.floors ?? null,
      direction: body.direction || null,
      status: body.status || 'updating',
      description: body.description || null,
    };
    let lot;
    if (db.isAvailable()) {
      const result = await db.query(
        'INSERT INTO lots (code, `group`, area_min, area_max, build_area, floors, direction, status, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [data.code, data.group, data.area_min, data.area_max, data.build_area, data.floors, data.direction, data.status, data.description],
      );
      lot = await fetchLotById(result.insertId);
    } else {
      lot = store.createLot(data);
    }
    return res.status(201).json({ data: lot });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/lots/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body || {};
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'id lô không hợp lệ.' });
  try {
    const allowed = ['code', 'group', 'area_min', 'area_max', 'build_area', 'floors', 'direction', 'status', 'description'];
    const patch = {};
    for (const key of allowed) {
      if (body[key] !== undefined) patch[key] = body[key];
    }
    if (patch.code) patch.code = String(patch.code).trim().toUpperCase();
    if (patch.status && !['available', 'reserved', 'sold', 'updating'].includes(patch.status)) {
      return res.status(400).json({ error: 'Trạng thái lô phải là available / reserved / sold / updating.' });
    }
    if (db.isAvailable()) {
      const sets = [];
      const params = [];
      for (const [k, v] of Object.entries(patch)) {
        sets.push(`\`${k}\` = ?`);
        params.push(v);
      }
      if (sets.length) {
        params.push(id);
        await db.query(`UPDATE lots SET ${sets.join(', ')} WHERE id = ?`, params);
      }
      const lot = await fetchLotById(id);
      if (!lot) return res.status(404).json({ error: 'Không tìm thấy lô đất.' });
      return res.json({ data: lot });
    }
    const lot = store.updateLot(id, patch);
    if (!lot) return res.status(404).json({ error: 'Không tìm thấy lô đất.' });
    return res.json({ data: lot });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/lots/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'id lô không hợp lệ.' });
  try {
    const lot = await fetchLotById(id);
    if (!lot) return res.status(404).json({ error: 'Không tìm thấy lô đất.' });
    if (db.isAvailable()) {
      const rows = await db.query('SELECT COUNT(*) AS c FROM bookings WHERE lot_id = ? AND status IN (?, ?)', [id, 'pending', 'confirmed']);
      if (Number(rows[0].c) > 0) {
        return res.status(400).json({ error: 'Lô đang có booking giữ chỗ — không xóa được, hãy đổi trạng thái lô thành sold/updating.' });
      }
      await db.query('DELETE FROM lots WHERE id = ?', [id]);
    } else {
      const held = store.getAllBookings().some((b) => b.lot_id === id && (b.status === 'pending' || b.status === 'confirmed'));
      if (held) {
        return res.status(400).json({ error: 'Lô đang có booking giữ chỗ — không xóa được, hãy đổi trạng thái lô thành sold/updating.' });
      }
      store.deleteLot(id);
    }
    return res.json({ data: { deleted: true } });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.locals.store = store;
app.ensureAdminUser = ensureAdminUser;

module.exports = app;
