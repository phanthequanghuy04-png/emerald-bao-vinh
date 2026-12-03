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
 *   GET  /api/admin/users/:id (Bearer JWT, role admin)
 *   GET  /api/admin/users/export (Bearer JWT, role admin)
 *   GET  /api/admin/site-visits/export (Bearer JWT, role admin)
 *   GET  /api/admin/payments (Bearer JWT, role admin)
 *   PATCH /api/admin/payments/:id (Bearer JWT, role admin)
 *   PATCH /api/auth/me (Bearer JWT, chi name/address/dob/need/lot)
 *
 * SCHEMA v2: users them username/terms_accepted/terms_accepted_at/
 * updated_at; site_visits them need_other; lots them cac cot dac ta T1
 * (width_m/depth_m/build_footprint/density_min/density_max/bedrooms/
 * bathrooms). KHONG co cot gia. Dang ky yeu cau them confirm_password
 * (phai khop password) va terms_accepted=true (theo form demo 3 buoc).
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db');
const { MemoryStore } = require('./store');
const { applyLotFilters, publicUser, normalizeRole } = require('./utils');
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
  return /^\d{10}$/.test(String(phone || '').replace(/[\s.\-]/g, ''));
}

// --- Chuan hoa / validation theo audit demo v22 (schema v2) -------------
// 12 gia tri "Ban can ho tro gi?" tren form dat lich demo.
const VISIT_NEEDS = ['Giữ chỗ/booking 50 triệu', 'Đặt lịch xem đất', 'Tư vấn căn T1', 'Bảng giá từng căn', 'Pháp lý & sổ hồng', 'Vay MB 70%', 'Mặt bằng tổng thể', 'Xem nhà mẫu T1', 'Chính sách bán hàng', 'Vị trí & liên kết vùng', 'Tiện ích nội khu', 'Khác'];
// Tap gia tri "Lo/căn" tren form dat lich demo.
const VISIT_LOTS = ['Chưa chọn lô cụ thể', 'LK05', 'LK13', 'Căn T1 khác'];
// Nhu cau mua + lo quan tam tren form dang ky demo (3 buoc).
const REGISTER_NEEDS = ['Để ở', 'Đầu tư', 'Cho thuê'];
const REGISTER_LOTS = ['Chưa chọn', 'LK05', 'LK13'];

/** Strip khoang trang / dau cham / dau gach ngang khoi SDT. */
function stripPhone(v) {
  return String(v || '').replace(/[\s.\-]/g, '');
}

/** Thoi diem hien tai theo gio Viet Nam (+07:00), dung UTC getter. */
function vnNowParts() {
  const d = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, day: d.getUTCDate(), hh: d.getUTCHours(), mm: d.getUTCMinutes(), ss: d.getUTCSeconds() };
}
function vnTodayStr() {
  const { y, m, day } = vnNowParts();
  return `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
/** 'YYYYMMDD' theo gio VN — dung sinh ma booking, thong nhat 2 nhanh. */
function vnYmdCompact() {
  return vnTodayStr().replace(/-/g, '');
}
function vnTimestampStr() {
  const { y, m, day, hh, mm, ss } = vnNowParts();
  const p = (n) => String(n).padStart(2, '0');
  return `${y}-${p(m)}-${p(day)} ${p(hh)}:${p(mm)}:${p(ss)}`;
}

/** Chuan hoa DATE ve 'YYYY-MM-DD'; tra null neu trong, undefined neu sai dinh dang. */
function normalizeDateStr(v) {
  if (v === null || v === undefined || v === '') return null;
  const str = String(v).trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(str) ? str : undefined;
}

/** Chuan hoa TIME ve 'HH:MM:SS'; tra null neu trong, undefined neu sai dinh dang. */
function normalizeTimeStr(v) {
  if (v === null || v === undefined || v === '') return null;
  const m = String(v).trim().match(/^(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return undefined;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  const ss = Number(m[3] || '00');
  if (hh > 23 || mm > 59 || ss > 59) return undefined;
  return `${m[1]}:${m[2]}:${String(ss).padStart(2, '0')}`;
}

/** Ngay sinh hop le: dung dinh dang, nam >= 1930, truoc hom nay (gio VN). */
function isValidDob(dob) {
  const str = normalizeDateStr(dob);
  if (!str) return false;
  if (Number(str.slice(0, 4)) < 1930) return false;
  return str < vnTodayStr();
}

/** Chuan hoa 1 dong site_visit tu fallback giong he MySQL (DATE/TIME). */
function normalizeVisitRow(v) {
  if (!v) return null;
  const out = { ...v };
  out.visit_date = normalizeDateStr(v.visit_date);
  const t = normalizeTimeStr(v.visit_time);
  out.visit_time = t === undefined ? v.visit_time : t;
  return out;
}

/**
 * Validate cac truong lich xem dat. `input` la cac truong gui len,
 * `existing` la lich hien co (null khi tao moi), `allowPast` cho phep
 * admin doi ngay ve qua khu. Tra { error } hoac { patch } (da chuan hoa).
 */
function validateVisitFields(input, existing, { allowPast = false } = {}) {
  const patch = {};
  const effNeed = input.need !== undefined ? input.need : existing?.need;
  const effDateRaw = input.date !== undefined || input.visit_date !== undefined
    ? (input.date ?? input.visit_date ?? null)
    : existing?.visit_date;
  if (input.need !== undefined) {
    if (!VISIT_NEEDS.includes(input.need)) {
      return { error: 'Nhu cầu hỗ trợ không hợp lệ (chọn 1 trong 12 lựa chọn trên form).' };
    }
    patch.need = input.need;
  }
  if (input.need_other !== undefined || input.need !== undefined) {
    const other = input.need_other !== undefined ? input.need_other : null;
    if (effNeed === 'Khác') {
      const text = String(other || '').trim();
      if (!text) return { error: 'Bạn chọn "Khác" — vui lòng nhập nội dung cần hỗ trợ.' };
      if (text.length > 200) return { error: 'Nội dung "Khác" tối đa 200 ký tự.' };
      patch.need_other = text;
    } else {
      patch.need_other = null;
    }
  }
  if (input.lot !== undefined) {
    if (!VISIT_LOTS.includes(input.lot)) {
      return { error: 'Lô/căn không hợp lệ.' };
    }
    patch.lot = input.lot;
  }
  if (input.date !== undefined || input.visit_date !== undefined) {
    const d = normalizeDateStr(input.date ?? input.visit_date ?? null);
    if (d === undefined) return { error: 'Ngày hẹn không đúng định dạng YYYY-MM-DD.' };
    patch.visit_date = d;
  }
  if (input.time !== undefined || input.visit_time !== undefined) {
    const t = normalizeTimeStr(input.time ?? input.visit_time ?? null);
    if (t === undefined) return { error: 'Giờ hẹn không đúng định dạng HH:MM.' };
    patch.visit_time = t;
  }
  const effDate = patch.visit_date !== undefined ? patch.visit_date : normalizeDateStr(effDateRaw);
  if (effNeed === 'Đặt lịch xem đất' && !effDate) {
    return { error: 'Vui lòng chọn ngày hẹn để đặt lịch xem đất.' };
  }
  if (effDate && !allowPast && effDate < vnTodayStr()) {
    return { error: 'Ngày hẹn không được là ngày trong quá khứ.' };
  }
  const msg = input.msg !== undefined || input.message !== undefined ? (input.msg ?? input.message ?? null) : undefined;
  if (msg !== undefined) {
    if (msg !== null && String(msg).length > 300) return { error: 'Ghi chú tối đa 300 ký tự.' };
    patch.message = msg;
  }
  if (input.email !== undefined) {
    if (input.email !== null && input.email !== '' && !isValidEmail(input.email)) {
      return { error: 'Email không hợp lệ.' };
    }
    patch.email = input.email || null;
  }
  if (input.customer_name !== undefined) patch.customer_name = String(input.customer_name || '').trim();
  if (input.phone !== undefined) {
    const ph = stripPhone(input.phone);
    if (ph && !isValidPhone(ph) && ph !== 'admin') {
      return { error: 'Số điện thoại phải có đúng 10 chữ số.' };
    }
    patch.phone = ph || null;
  }
  return { patch };
}

/** Chan dat 2 lich trung: cung user + cung lo + cung ngay + cung gio, trang thai pending/confirmed. */
async function hasDuplicateVisit(userId, lot, date, time, excludeId) {
  if (!userId || !lot || !date || !time) return false;
  if (db.isAvailable()) {
    const rows = await db.query(
      "SELECT COUNT(*) AS c FROM site_visits WHERE user_id = ? AND lot = ? AND visit_date = ? AND visit_time = ? AND status IN ('pending', 'confirmed') AND id <> ?",
      [userId, lot, date, time, excludeId || -1],
    );
    return Number(rows[0].c) > 0;
  }
  return store.getAllSiteVisits().some((v) => v.user_id === userId && v.lot === lot && normalizeDateStr(v.visit_date) === date && normalizeTimeStr(v.visit_time) === time && (v.status === 'pending' || v.status === 'confirmed') && v.id !== excludeId);
}

/** Chan booking trung: cung user + cung lo dang pending/confirmed. */
async function hasDuplicateBooking(userId, lotId, excludeId) {
  if (!userId || !lotId) return false;
  if (db.isAvailable()) {
    const rows = await db.query(
      "SELECT COUNT(*) AS c FROM bookings WHERE user_id = ? AND lot_id = ? AND status IN ('pending', 'confirmed') AND id <> ?",
      [userId, lotId, excludeId || -1],
    );
    return Number(rows[0].c) > 0;
  }
  return store.getAllBookings().some((b) => b.user_id === userId && b.lot_id === lotId && (b.status === 'pending' || b.status === 'confirmed') && b.id !== excludeId);
}

// --- CSV export (admin) ----------------------------------------------------
function csvCell(v) {
  const str = v === null || v === undefined ? '' : String(v);
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}
function sendCsv(res, filename, headers, rows) {
  const lines = [headers.map(csvCell).join(',')];
  rows.forEach((r) => lines.push(r.map(csvCell).join(',')));
  res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${filename}"`,
  });
  // BOM UTF-8 de Excel mo dung tieng Viet.
  res.send(`\ufeff${lines.join('\r\n')}\r\n`);
}
const VISIT_STATUS_VN = { pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', cancelled: 'Đã hủy' };
function visitNeedDisplay(v) {
  if (v.need === 'Khác' && v.need_other) return `Khác: ${v.need_other}`;
  return v.need;
}
function dateOnly(v) {
  if (!v) return '';
  return String(v).slice(0, 10);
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
    width_m: numOrNull(lot.width_m),
    depth_m: numOrNull(lot.depth_m),
    build_footprint: numOrNull(lot.build_footprint),
    density_min: numOrNull(lot.density_min),
    density_max: numOrNull(lot.density_max),
    bedrooms: lot.bedrooms === null || lot.bedrooms === undefined ? null : Number(lot.bedrooms),
    bathrooms: lot.bathrooms === null || lot.bathrooms === undefined ? null : Number(lot.bathrooms),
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
      'SELECT id, code, `group`, area_min, area_max, build_area, floors, width_m, depth_m, build_footprint, density_min, density_max, bedrooms, bathrooms, direction, status, description, created_at, updated_at FROM lots ORDER BY id ASC',
    );
    return rows.map(normalizeLot);
  }
  return store.getLots();
}

async function fetchLotByCode(code) {
  if (db.isAvailable()) {
    const rows = await db.query(
      'SELECT id, code, `group`, area_min, area_max, build_area, floors, width_m, depth_m, build_footprint, density_min, density_max, bedrooms, bathrooms, direction, status, description, created_at, updated_at FROM lots WHERE code = ?',
      [code],
    );
    return rows[0] ? normalizeLot(rows[0]) : null;
  }
  return store.getLotByCode(code);
}

async function fetchLotById(id) {
  if (db.isAvailable()) {
    const rows = await db.query(
      'SELECT id, code, `group`, area_min, area_max, build_area, floors, width_m, depth_m, build_footprint, density_min, density_max, bedrooms, bathrooms, direction, status, description, created_at, updated_at FROM lots WHERE id = ?',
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
    const clean = stripPhone(idn);
    const rows = await db.query('SELECT * FROM users WHERE phone = ? OR username = ?', [clean, idn]);
    return rows[0] || null;
  }
  if (idn.indexOf('@') >= 0) return store.findUserByEmail(idn);
  return store.findUserByPhone(idn) || store.findUserByUsername(idn);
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
        'UPDATE users SET name = ?, email = ?, username = ?, password_hash = ?, role = ? WHERE id = ?',
        ['Quản trị viên', email, 'admin', password_hash, 'admin', rows[0].id],
      );
      return rows[0].id;
    }
    const result = await db.query(
      'INSERT INTO users (name, email, phone, username, password_hash, role, terms_accepted) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ['Quản trị viên', email, 'admin', 'admin', password_hash, 'admin', 0],
    );
    return result.insertId;
  }
  const existing = store.findUserByEmail(email) || store.findUserByPhone('admin');
  if (existing) {
    store.updateUser(existing.id, { name: 'Quản trị viên', email, password_hash, role: 'admin' });
    return existing.id;
  }
  const created = store.createUser({ name: 'Quản trị viên', email, phone: 'admin', username: 'admin', password_hash });
  store.updateUser(created.id, { role: 'admin' });
  return created.id;
}

// Đồng bộ tài khoản admin từ biến môi trường (có thử lại). Dùng chung một
// promise cho mọi request: route đăng nhập chờ tối đa ~12s để mật khẩu admin
// được cập nhật xong rồi mới kiểm tra mật khẩu — tránh lỗi "Sai tên đăng
// nhập hoặc mật khẩu" ngay sau redeploy khi TiDB timeout lúc cold start.
let adminSyncPromise = null;
function ensureAdminSynced() {
  if (adminSyncPromise) return adminSyncPromise;
  adminSyncPromise = (async () => {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await ensureAdminUser();
        return true;
      } catch (err) {
        console.warn(`[admin] Đồng bộ tài khoản admin lần ${attempt}/3 thất bại (${err.message}).`);
        if (attempt < 3) await new Promise((r) => setTimeout(r, 3000));
      }
    }
    return false;
  })();
  return adminSyncPromise;
}

// --- Health / lô đất --------------------------------------------------------

app.get('/api/health', (req, res) => {
  // api.ts doc json.data (isApiAvailable doc data.ok) nen tra them
  // truong data chua cung noi dung — giu nguyen cac truong cu.
  const body = {
    ok: true,
    mode: mode(),
    db: db.isAvailable(),
    db_error: db.isAvailable() ? null : db.getLastError(),
    note:
      mode() === 'fallback'
        ? 'MySQL chưa kết nối được — API đang dùng dữ liệu mẫu trong bộ nhớ (emerald.sql).'
        : 'Đang dùng DB MySQL `emerald` thật.',
  };
  res.json({ ...body, data: body });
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
  const { name, email, phone, password, confirm_password, terms_accepted, username, address, dob, need, lot } = req.body || {};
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
  // Form dang ky demo (3 buoc) co o nhap lai mat khau + tick dong y dieu
  // khoan bat buoc — API yeu cau them 2 truong nay (thay doi hop dong
  // duy nhat cua schema v2; nhom frontend dang build lai form se gui).
  if (confirm_password === undefined || String(confirm_password) !== String(password)) {
    return res.status(400).json({ error: 'Mật khẩu nhập lại chưa khớp.' });
  }
  if (terms_accepted !== true && terms_accepted !== 1 && terms_accepted !== 'true') {
    return res.status(400).json({ error: 'Vui lòng đồng ý điều khoản sử dụng để tạo tài khoản.' });
  }
  if (dob !== undefined && dob !== null && dob !== '' && !isValidDob(dob)) {
    return res.status(400).json({ error: 'Ngày sinh không hợp lệ (phải trước hôm nay, năm sinh từ 1930 trở đi).' });
  }
  if (need !== undefined && need !== null && need !== '' && !REGISTER_NEEDS.includes(need)) {
    return res.status(400).json({ error: 'Nhu cầu mua phải là Để ở / Đầu tư / Cho thuê.' });
  }
  if (lot !== undefined && lot !== null && lot !== '' && !REGISTER_LOTS.includes(lot)) {
    return res.status(400).json({ error: 'Lô quan tâm phải là Chưa chọn / LK05 / LK13.' });
  }
  try {
    const cleanPhone = stripPhone(phone);
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanUsername = username ? String(username).trim() : cleanPhone;
    const byPhone = await fetchUserByIdentifier(cleanPhone);
    if (byPhone) {
      return res.status(409).json({ error: 'Số điện thoại này đã có tài khoản — hãy đăng nhập.' });
    }
    const byEmail = await fetchUserByIdentifier(cleanEmail);
    if (byEmail) {
      return res.status(409).json({ error: 'Email này đã được đăng ký. Vui lòng dùng email khác hoặc đăng nhập.' });
    }
    if (cleanUsername !== cleanPhone) {
      const byUsername = db.isAvailable()
        ? (await db.query('SELECT id FROM users WHERE username = ?', [cleanUsername]))[0]
        : store.findUserByUsername(cleanUsername);
      if (byUsername) {
        return res.status(409).json({ error: 'Tên đăng nhập này đã được dùng.' });
      }
    }
    // Tài khoản đăng ký qua API luôn được hash bcrypt thật.
    const password_hash = await hashPassword(String(password));
    let user;
    if (db.isAvailable()) {
      const result = await db.query(
        'INSERT INTO users (name, email, phone, username, password_hash, role, address, dob, need, lot, terms_accepted, terms_accepted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [String(name).trim(), cleanEmail, cleanPhone, cleanUsername, password_hash, 'user', address || null, dob || null, need || null, lot || null, 1, vnTimestampStr()],
      );
      // Lay lai dong vua tao de co created_at (giong nhanh fallback).
      const rows = await db.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
      user = publicUser(rows[0]);
    } else {
      user = publicUser(
        store.createUser({
          name: String(name).trim(),
          email: cleanEmail,
          phone: cleanPhone,
          username: cleanUsername,
          password_hash,
          address: address || null,
          dob: dob || null,
          need: need || null,
          lot: lot || null,
          terms_accepted: 1,
          terms_accepted_at: vnTimestampStr(),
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
    // Chờ đồng bộ mật khẩu admin từ biến môi trường xong (tối đa ~12s) rồi
    // mới kiểm tra mật khẩu, tránh lỗi sai mật khẩu ngay sau redeploy.
    await Promise.race([ensureAdminSynced(), new Promise((r) => setTimeout(r, 12000))]);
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

app.patch('/api/auth/me', requireAuth, async (req, res) => {
  const body = req.body || {};
  try {
    const user = await fetchUserById(Number(req.user.id));
    if (!user) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    const patch = {};
    if (body.name !== undefined) {
      if (!String(body.name).trim()) return res.status(400).json({ error: 'Vui lòng nhập họ tên.' });
      patch.name = String(body.name).trim();
    }
    if (body.address !== undefined) patch.address = body.address || null;
    if (body.dob !== undefined) {
      if (body.dob !== null && body.dob !== '' && !isValidDob(body.dob)) {
        return res.status(400).json({ error: 'Ngày sinh không hợp lệ (phải trước hôm nay, năm sinh từ 1930 trở đi).' });
      }
      patch.dob = body.dob || null;
    }
    if (body.need !== undefined) {
      if (body.need !== null && body.need !== '' && !REGISTER_NEEDS.includes(body.need)) {
        return res.status(400).json({ error: 'Nhu cầu mua phải là Để ở / Đầu tư / Cho thuê.' });
      }
      patch.need = body.need || null;
    }
    if (body.lot !== undefined) {
      if (body.lot !== null && body.lot !== '' && !REGISTER_LOTS.includes(body.lot)) {
        return res.status(400).json({ error: 'Lô quan tâm phải là Chưa chọn / LK05 / LK13.' });
      }
      patch.lot = body.lot || null;
    }
    // Khong cho doi email/phone/role/username qua route nay.
    if (db.isAvailable()) {
      const sets = [];
      const params = [];
      for (const [k, v] of Object.entries(patch)) {
        sets.push(`\`${k}\` = ?`);
        params.push(v);
      }
      if (sets.length) {
        params.push(user.id);
        await db.query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, params);
      }
      const updated = await fetchUserById(user.id);
      return res.json({ data: publicUser(updated) });
    }
    return res.json({ data: publicUser(store.updateUser(user.id, patch)) });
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
    const phone = stripPhone(body.phone || me?.phone || '');
    if (!customer_name) return res.status(400).json({ error: 'Vui lòng nhập họ tên.' });
    if (!isValidPhone(phone) && phone !== 'admin') {
      return res.status(400).json({ error: 'Số điện thoại phải có đúng 10 chữ số.' });
    }
    if (body.email && !isValidEmail(body.email)) {
      return res.status(400).json({ error: 'Email không hợp lệ.' });
    }
    const { error, patch } = validateVisitFields(body, null);
    if (error) return res.status(400).json({ error });
    const data = {
      user_id: Number.isInteger(userId) && userId > 0 ? userId : null,
      customer_name,
      phone,
      email: body.email || me?.email || null,
      need: patch.need || 'Đặt lịch xem đất',
      need_other: patch.need_other || null,
      lot: patch.lot || 'Chưa chọn lô cụ thể',
      visit_date: patch.visit_date ?? null,
      visit_time: patch.visit_time ?? null,
      message: patch.message ?? null,
    };
    if (await hasDuplicateVisit(data.user_id, data.lot, data.visit_date, data.visit_time, null)) {
      return res.status(409).json({ error: 'Bạn đã có lịch hẹn trùng lô, ngày và giờ này — vui lòng chọn giờ khác.' });
    }
    let visit;
    if (db.isAvailable()) {
      const result = await db.query(
        'INSERT INTO site_visits (user_id, customer_name, phone, email, need, need_other, lot, visit_date, visit_time, message, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [data.user_id, data.customer_name, data.phone, data.email, data.need, data.need_other, data.lot, data.visit_date, data.visit_time, data.message, 'pending'],
      );
      const rows = await db.query('SELECT * FROM site_visits WHERE id = ?', [result.insertId]);
      visit = normalizeVisitRow(rows[0]);
    } else {
      visit = normalizeVisitRow(store.createSiteVisit(data));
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
      list = list.map(normalizeVisitRow);
    } else {
      list = store.getSiteVisitsByUser(userId).map(normalizeVisitRow);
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
    const { error, patch } = validateVisitFields(body, visit);
    if (error) return res.status(400).json({ error });
    if (body.status !== undefined) {
      const st = VISIT_STATUSES.includes(body.status) ? body.status : toVisitStatus(body.status);
      patch.status = st;
    }
    // Chan trung lich khi doi sang lo/ngay/gio da co lich pending/confirmed.
    const effLot = patch.lot !== undefined ? patch.lot : visit.lot;
    const effDate = patch.visit_date !== undefined ? patch.visit_date : visit.visit_date;
    const effTime = patch.visit_time !== undefined ? patch.visit_time : visit.visit_time;
    if (await hasDuplicateVisit(visit.user_id, effLot, effDate, normalizeTimeStr(effTime), id)) {
      return res.status(409).json({ error: 'Bạn đã có lịch hẹn trùng lô, ngày và giờ này — vui lòng chọn giờ khác.' });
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
      return res.json({ data: normalizeVisitRow(rows[0]) });
    }
    return res.json({ data: normalizeVisitRow(store.updateSiteVisit(id, patch)) });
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
    const phone = stripPhone(body.phone || me?.phone || '');
    if (!customer_name) return res.status(400).json({ error: 'Vui lòng nhập họ tên.' });
    if (!isValidPhone(phone) && phone !== 'admin') {
      return res.status(400).json({ error: 'Số điện thoại phải có đúng 10 chữ số.' });
    }
    if (body.email && !isValidEmail(body.email)) {
      return res.status(400).json({ error: 'Email không hợp lệ.' });
    }
    let lot = null;
    if (body.lot_code) lot = await fetchLotByCode(String(body.lot_code).toUpperCase());
    else if (body.lot_id) lot = await fetchLotById(Number(body.lot_id));
    if (body.lot_code && !lot) return res.status(404).json({ error: 'Không tìm thấy lô đất.' });
    // Chi chan lo 'sold': 17 lo seed deu 'updating' va demo nhan booking
    // GĐ1 cho moi lo — chan them se lam hong luong demo.
    if (lot && lot.status === 'sold') {
      return res.status(400).json({ error: `Lô ${lot.code} đã bán — vui lòng chọn lô khác.` });
    }
    // Chan booking trung: cung user + cung lo dang pending/confirmed.
    const uid = Number.isInteger(userId) && userId > 0 ? userId : null;
    if (lot && await hasDuplicateBooking(uid, lot.id, null)) {
      return res.status(409).json({ error: `Bạn đã có booking giữ chỗ lô ${lot.code} đang chờ/xác nhận — vui lòng chọn lô khác.` });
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
        // Ma booking dung ngay gio Viet Nam (+07:00), thong nhat voi nhanh fallback.
        const ymd = vnYmdCompact();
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

// Loc tai khoan theo role (admin): all/admin/user/khach/customer/locked/khoa/active.
function applyUserRoleFilter(list, roleParam) {
  const r = String(roleParam || '').trim().toLowerCase();
  if (!r || r === 'all') return list;
  if (r === 'locked' || r === 'khóa' || r === 'khoa') return list.filter((u) => u.locked);
  if (r === 'active' || r === 'đang hoạt động') return list.filter((u) => !u.locked);
  if (r === 'khách' || r === 'khach' || r === 'customer') return list.filter((u) => normalizeRole(u.role) === 'user');
  return list.filter((u) => normalizeRole(u.role) === r);
}

async function fetchAdminUsers(req) {
  let list;
  if (db.isAvailable()) {
    const rows = await db.query('SELECT id, name, email, phone, username, role, address, dob, need, lot, locked, terms_accepted, terms_accepted_at, created_at, updated_at FROM users ORDER BY id ASC');
    list = rows.map((u) => publicUser({ ...u, password_hash: undefined }));
  } else {
    list = store.getUsers().map(publicUser);
  }
  const q = String(req.query.q || '').trim().toLowerCase();
  if (q) {
    list = list.filter((u) => `${u.name} ${u.phone} ${u.username || ''} ${u.email || ''} ${u.address || ''} ${u.need || ''} ${u.lot || ''}`.toLowerCase().includes(q));
  }
  return applyUserRoleFilter(list, req.query.role);
}

app.get('/api/admin/users', requireAuth, requireAdmin, async (req, res) => {
  try {
    const list = await fetchAdminUsers(req);
    return res.json({ data: list, total: list.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// CSV tai khoan (11 cot nhu demo) — dat TRUOC route /:id de 'export'
// khong bi hieu la id. Ton trong cung bo loc q/role nhu route list.
app.get('/api/admin/users/export', requireAuth, requireAdmin, async (req, res) => {
  try {
    const list = await fetchAdminUsers(req);
    const counts = {};
    let visits = [];
    if (db.isAvailable()) {
      const rows = await db.query('SELECT user_id, COUNT(*) AS c FROM site_visits GROUP BY user_id');
      rows.forEach((r) => { counts[r.user_id] = Number(r.c); });
    } else {
      store.getAllSiteVisits().forEach((v) => { if (v.user_id) counts[v.user_id] = (counts[v.user_id] || 0) + 1; });
    }
    const rows = list.map((u) => [
      u.name, u.phone, u.email || '', u.address || '', dateOnly(u.dob),
      u.need || '', u.lot || '', u.role === 'admin' ? 'Admin' : 'Khách',
      u.locked ? 'Đã khóa' : 'Đang hoạt động', dateOnly(u.created_at), counts[u.id] || 0,
    ]);
    return sendCsv(res, 'emerald-tai-khoan.csv',
      ['Họ tên', 'SĐT', 'Email', 'Địa chỉ', 'Ngày sinh', 'Nhu cầu mua', 'Lô/căn', 'Vai trò', 'Trạng thái', 'Ngày đăng ký', 'Số lịch đã đặt'], rows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Chi tiet 1 tai khoan kem danh sach lich xem dat cua ho.
app.get('/api/admin/users/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'id tài khoản không hợp lệ.' });
  try {
    const target = await fetchUserById(id);
    if (!target) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    let visits;
    if (db.isAvailable()) {
      visits = (await db.query('SELECT * FROM site_visits WHERE user_id = ? ORDER BY id DESC', [id])).map(normalizeVisitRow);
    } else {
      visits = store.getSiteVisitsByUser(id).map(normalizeVisitRow);
    }
    return res.json({ data: { ...publicUser(target), site_visits: visits, visits_count: visits.length } });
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
      const r = normalizeRole(body.role);
      if (!['user', 'admin'].includes(r)) return res.status(400).json({ error: 'Vai trò phải là user hoặc admin.' });
      patch.role = r;
    }
    if (body.locked !== undefined) patch.locked = body.locked ? 1 : 0;
    if (body.name !== undefined) patch.name = String(body.name).trim();
    if (body.need !== undefined) patch.need = body.need;
    if (body.lot !== undefined) patch.lot = body.lot;
    if (body.email !== undefined) {
      if (body.email !== null && body.email !== '' && !isValidEmail(body.email)) {
        return res.status(400).json({ error: 'Email không hợp lệ.' });
      }
      const clean = body.email ? String(body.email).trim().toLowerCase() : null;
      if (clean && clean !== (target.email || '').toLowerCase()) {
        const clash = await fetchUserByIdentifier(clean);
        if (clash && clash.id !== id) return res.status(409).json({ error: 'Email này đã được dùng bởi tài khoản khác.' });
      }
      patch.email = clean;
    }
    if (body.phone !== undefined) {
      const clean = stripPhone(body.phone);
      if (clean && clean !== 'admin' && !isValidPhone(clean)) {
        return res.status(400).json({ error: 'Số điện thoại phải có đúng 10 chữ số.' });
      }
      if (clean && clean !== target.phone) {
        const clash = await fetchUserByIdentifier(clean);
        if (clash && clash.id !== id) return res.status(409).json({ error: 'Số điện thoại này đã được dùng bởi tài khoản khác.' });
      }
      patch.phone = clean || null;
    }
    if (body.address !== undefined) patch.address = body.address || null;
    if (body.dob !== undefined) {
      if (body.dob !== null && body.dob !== '' && !isValidDob(body.dob)) {
        return res.status(400).json({ error: 'Ngày sinh không hợp lệ (phải trước hôm nay, năm sinh từ 1930 trở đi).' });
      }
      patch.dob = body.dob || null;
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

async function fetchAdminSiteVisits(req) {
  let list;
  if (db.isAvailable()) {
    list = (await db.query('SELECT * FROM site_visits ORDER BY id DESC')).map(normalizeVisitRow);
  } else {
    list = store.getAllSiteVisits().map(normalizeVisitRow);
  }
  const q = String(req.query.q || '').trim().toLowerCase();
  if (q) {
    list = list.filter((v) => `${v.customer_name} ${v.phone} ${v.email || ''} ${v.lot || ''} ${v.need} ${v.need_other || ''}`.toLowerCase().includes(q));
  }
  if (req.query.status) list = list.filter((v) => v.status === req.query.status);
  if (req.query.date) list = list.filter((v) => v.visit_date === req.query.date);
  return list;
}

app.get('/api/admin/site-visits', requireAuth, requireAdmin, async (req, res) => {
  try {
    const list = await fetchAdminSiteVisits(req);
    return res.json({ data: list, total: list.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// CSV lich xem dat (11 cot nhu demo) — ton trong cung bo loc q/status/date.
app.get('/api/admin/site-visits/export', requireAuth, requireAdmin, async (req, res) => {
  try {
    const list = await fetchAdminSiteVisits(req);
    const rows = list.map((v) => [
      v.customer_name, v.phone, v.email || '', visitNeedDisplay(v), v.lot || '',
      dateOnly(v.visit_date), v.visit_time || '', v.message || '', v.admin_note || '',
      VISIT_STATUS_VN[v.status] || v.status, dateOnly(v.created_at),
    ]);
    return sendCsv(res, 'emerald-lich-xem-dat.csv',
      ['Họ tên', 'SĐT', 'Email', 'Nhu cầu', 'Lô/căn', 'Ngày xem', 'Giờ xem', 'Ghi chú khách', 'Ghi chú admin', 'Trạng thái', 'Ngày tạo'], rows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/site-visits/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body || {};
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'id lịch hẹn không hợp lệ.' });
  try {
    let existing;
    if (db.isAvailable()) {
      const rows = await db.query('SELECT * FROM site_visits WHERE id = ?', [id]);
      existing = rows[0] || null;
    } else {
      existing = store.getAllSiteVisits().find((v) => v.id === id) || null;
    }
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy lịch hẹn.' });
    // Admin duoc sua them need/lot/message + thong tin khach; ngay qua khu
    // van cho phep (admin doi lich), nhung dinh dang ngay/gio phai dung.
    const { error, patch } = validateVisitFields(body, existing, { allowPast: true });
    if (error) return res.status(400).json({ error });
    if (body.customer_name !== undefined && patch.customer_name !== undefined && !patch.customer_name) {
      return res.status(400).json({ error: 'Vui lòng nhập họ tên.' });
    }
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
      return res.json({ data: normalizeVisitRow(rows[0]) });
    }
    const updated = store.updateSiteVisit(id, patch);
    if (!updated) return res.status(404).json({ error: 'Không tìm thấy lịch hẹn.' });
    return res.json({ data: normalizeVisitRow(updated) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// --- Admin: payments (thanh toan coc giu cho) ------------------------------
app.get('/api/admin/payments', requireAuth, requireAdmin, async (req, res) => {
  try {
    let list;
    if (db.isAvailable()) {
      list = (await db.query('SELECT * FROM payments ORDER BY id DESC')).map(normalizePayment);
    } else {
      list = store.getAllPayments().map(normalizePayment);
    }
    if (req.query.booking_id) list = list.filter((p) => String(p.booking_id) === String(req.query.booking_id));
    if (req.query.status) list = list.filter((p) => p.status === req.query.status);
    return res.json({ data: list, total: list.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/payments/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body || {};
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'id thanh toán không hợp lệ.' });
  try {
    const patch = {};
    if (body.method !== undefined) {
      if (!['bank_transfer', 'cash'].includes(body.method)) {
        return res.status(400).json({ error: 'Phương thức phải là bank_transfer hoặc cash.' });
      }
      patch.method = body.method;
    }
    if (body.status !== undefined) {
      if (!['unpaid', 'paid'].includes(body.status)) {
        return res.status(400).json({ error: 'Trạng thái thanh toán phải là unpaid hoặc paid.' });
      }
      patch.status = body.status;
    }
    if (body.paid_at !== undefined) patch.paid_at = body.paid_at || null;
    if (body.note !== undefined) patch.note = body.note;
    if (db.isAvailable()) {
      const rows = await db.query('SELECT * FROM payments WHERE id = ?', [id]);
      if (!rows[0]) return res.status(404).json({ error: 'Không tìm thấy thanh toán.' });
      const sets = [];
      const params = [];
      for (const [k, v] of Object.entries(patch)) {
        sets.push(`\`${k}\` = ?`);
        params.push(v);
      }
      if (sets.length) {
        params.push(id);
        await db.query(`UPDATE payments SET ${sets.join(', ')} WHERE id = ?`, params);
      }
      const updated = await db.query('SELECT * FROM payments WHERE id = ?', [id]);
      return res.json({ data: normalizePayment(updated[0]) });
    }
    const updated = store.updatePayment(id, patch);
    if (!updated) return res.status(404).json({ error: 'Không tìm thấy thanh toán.' });
    return res.json({ data: normalizePayment(updated) });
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
    const lots = await fetchLots();
    res.json({ data: lots, total: lots.length });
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
      width_m: body.width_m ?? null,
      depth_m: body.depth_m ?? null,
      build_footprint: body.build_footprint ?? null,
      density_min: body.density_min ?? null,
      density_max: body.density_max ?? null,
      bedrooms: body.bedrooms ?? null,
      bathrooms: body.bathrooms ?? null,
      direction: body.direction || null,
      status: body.status || 'updating',
      description: body.description || null,
    };
    let lot;
    if (db.isAvailable()) {
      const result = await db.query(
        'INSERT INTO lots (code, `group`, area_min, area_max, build_area, floors, width_m, depth_m, build_footprint, density_min, density_max, bedrooms, bathrooms, direction, status, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [data.code, data.group, data.area_min, data.area_max, data.build_area, data.floors, data.width_m, data.depth_m, data.build_footprint, data.density_min, data.density_max, data.bedrooms, data.bathrooms, data.direction, data.status, data.description],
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
    const allowed = ['code', 'group', 'area_min', 'area_max', 'build_area', 'floors', 'width_m', 'depth_m', 'build_footprint', 'density_min', 'density_max', 'bedrooms', 'bathrooms', 'direction', 'status', 'description'];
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
app.ensureAdminSynced = ensureAdminSynced;

module.exports = app;
