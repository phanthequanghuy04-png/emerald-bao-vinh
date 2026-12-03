/**
 * Kho dữ liệu FALLBACK (bộ nhớ) — dùng khi MySQL chưa chạy được.
 * Cùng hình dạng với 5 bảng trong emerald.sql; khi DB thật sẵn sàng,
 * server dùng MySQL thay cho store này (xem src/db.js).
 * Bám đúng mẫu camping-shop server/src/store.js.
 */
const seed = require('./seed');

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

class MemoryStore {
  constructor() {
    this.users = clone(seed.users);
    this.lots = clone(seed.lots);
    this.siteVisits = clone(seed.siteVisits);
    this.bookings = clone(seed.bookings);
    this.payments = clone(seed.payments);
    this.nextUserId = 3;
    this.nextLotId = this.lots.length + 1;
    this.nextSiteVisitId = 2;
    this.nextBookingId = 2;
    this.nextPaymentId = 2;
  }

  // --- Users ---------------------------------------------------------------
  getUsers() {
    return clone(this.users).sort((a, b) => a.id - b.id);
  }

  findUserByEmail(email) {
    const normalized = String(email).trim().toLowerCase();
    const found = this.users.find((u) => (u.email || '').toLowerCase() === normalized);
    return found ? clone(found) : null;
  }

  findUserByPhone(phone) {
    const normalized = String(phone).trim().replace(/[\s.]/g, '');
    const found = this.users.find((u) => u.phone === normalized);
    return found ? clone(found) : null;
  }

  findUserById(id) {
    const found = this.users.find((u) => u.id === id);
    return found ? clone(found) : null;
  }

  createUser({ name, email, phone, password_hash, address, dob, need, lot }) {
    const user = {
      id: this.nextUserId++,
      name,
      email,
      phone: phone || null,
      password_hash,
      role: 'user',
      address: address || null,
      dob: dob || null,
      need: need || null,
      lot: lot || null,
      locked: 0,
      created_at: new Date().toISOString(),
    };
    this.users.push(clone(user));
    return clone(user);
  }

  updateUser(id, patch) {
    const user = this.users.find((u) => u.id === id);
    if (!user) return null;
    const allowed = ['name', 'email', 'phone', 'password_hash', 'role', 'address', 'dob', 'need', 'lot', 'locked'];
    for (const key of allowed) {
      if (patch[key] !== undefined) user[key] = patch[key];
    }
    return clone(user);
  }

  deleteUser(id) {
    const before = this.users.length;
    this.users = this.users.filter((u) => u.id !== id);
    return this.users.length < before;
  }

  // --- Lots ----------------------------------------------------------------
  getLots() {
    return clone(this.lots).sort((a, b) => a.id - b.id);
  }

  getLotById(id) {
    const found = this.lots.find((l) => l.id === id);
    return found ? clone(found) : null;
  }

  getLotByCode(code) {
    const found = this.lots.find((l) => l.code === code);
    return found ? clone(found) : null;
  }

  createLot(data) {
    const lot = {
      id: this.nextLotId++,
      code: data.code,
      group: data.group || data.code.slice(0, 4),
      area_min: data.area_min ?? null,
      area_max: data.area_max ?? null,
      build_area: data.build_area ?? null,
      floors: data.floors ?? null,
      direction: data.direction || null,
      status: data.status || 'updating',
      description: data.description || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.lots.push(clone(lot));
    return clone(lot);
  }

  updateLot(id, patch) {
    const lot = this.lots.find((l) => l.id === id);
    if (!lot) return null;
    const allowed = ['code', 'group', 'area_min', 'area_max', 'build_area', 'floors', 'direction', 'status', 'description'];
    for (const key of allowed) {
      if (patch[key] !== undefined) lot[key] = patch[key];
    }
    lot.updated_at = new Date().toISOString();
    return clone(lot);
  }

  deleteLot(id) {
    const before = this.lots.length;
    this.lots = this.lots.filter((l) => l.id !== id);
    return this.lots.length < before;
  }

  // --- Site visits (lịch xem đất) ------------------------------------------
  getSiteVisitsByUser(userId) {
    return clone(this.siteVisits.filter((v) => v.user_id === userId)).sort((a, b) => b.id - a.id);
  }

  getAllSiteVisits() {
    return clone(this.siteVisits).sort((a, b) => b.id - a.id);
  }

  createSiteVisit(data) {
    const visit = {
      id: this.nextSiteVisitId++,
      user_id: data.user_id || null,
      customer_name: data.customer_name,
      phone: data.phone,
      email: data.email || null,
      need: data.need || 'Đặt lịch xem đất',
      lot: data.lot || 'Chưa chọn lô cụ thể',
      visit_date: data.visit_date || null,
      visit_time: data.visit_time || null,
      message: data.message || null,
      admin_note: null,
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.siteVisits.unshift(clone(visit));
    return clone(visit);
  }

  updateSiteVisit(id, patch) {
    const visit = this.siteVisits.find((v) => v.id === id);
    if (!visit) return null;
    const allowed = ['need', 'lot', 'visit_date', 'visit_time', 'message', 'admin_note', 'status'];
    for (const key of allowed) {
      if (patch[key] !== undefined) visit[key] = patch[key];
    }
    visit.updated_at = new Date().toISOString();
    return clone(visit);
  }

  // --- Bookings (giữ chỗ 50 triệu, CK 2%) -----------------------------------
  getBookingsByUser(userId) {
    return clone(this.bookings.filter((b) => b.user_id === userId)).sort((a, b) => b.id - a.id);
  }

  getAllBookings() {
    return clone(this.bookings).sort((a, b) => b.id - a.id);
  }

  createBooking(data) {
    const id = this.nextBookingId++;
    const now = new Date();
    const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const booking = {
      id,
      code: `EBV-${ymd}-${String(id).padStart(4, '0')}`,
      user_id: data.user_id || null,
      lot_id: data.lot_id || null,
      customer_name: data.customer_name,
      phone: data.phone,
      email: data.email || null,
      amount: 50000000,
      discount_percent: 2.0,
      discount_amount: data.discount_amount ?? null,
      status: 'pending',
      note: data.note || null,
      admin_note: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.bookings.unshift(clone(booking));
    return clone(booking);
  }

  updateBooking(id, patch) {
    const booking = this.bookings.find((b) => b.id === id);
    if (!booking) return null;
    const allowed = ['status', 'admin_note', 'note', 'discount_amount'];
    for (const key of allowed) {
      if (patch[key] !== undefined) booking[key] = patch[key];
    }
    booking.updated_at = new Date().toISOString();
    return clone(booking);
  }

  // --- Payments --------------------------------------------------------------
  createPayment(data) {
    const payment = {
      id: this.nextPaymentId++,
      booking_id: data.booking_id,
      method: data.method || 'bank_transfer',
      amount: data.amount,
      status: data.status || 'unpaid',
      paid_at: data.paid_at || null,
      note: data.note || null,
      created_at: new Date().toISOString(),
    };
    this.payments.push(clone(payment));
    return clone(payment);
  }

  getPaymentsByBooking(bookingId) {
    return clone(this.payments.filter((p) => p.booking_id === bookingId));
  }
}

module.exports = { MemoryStore };
