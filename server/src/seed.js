/**
 * Dữ liệu mẫu dùng khi MySQL chưa chạy được (chế độ FALLBACK).
 *
 * Sao chép đúng từ emerald.sql. Khi MySQL chạy + đã import emerald.sql,
 * server dùng DB thật và KHÔNG dùng dữ liệu trong file này nữa
 * (xem src/db.js).
 *
 * LƯU Ý DỮ LIỆU THẬT (chỉ lấy từ thông tin Huy đã cung cấp):
 * - Nhà liền kề T1: lô LK05 (số 7–13, 16–22) và LK13 (số 2, 3, 4);
 *   đất 133–148m², diện tích xây dựng 88,89m², 3 tầng, diện tích sàn
 *   256,07m², kích thước 7m x 19m.
 * - Booking giữ chỗ 50.000.000đ, chiết khấu 2%; nhà thô 3 tầng, 4PN/4WC.
 * - Không lưu giá từng lô (khách liên hệ Em Hà để hỏi giá);
 *   trạng thái thật để 'updating' (đang cập nhật).
 */

// Mật khẩu demo của 2 tài khoản mẫu là '123456' (xem src/auth.js).
// Hash dưới đây là PLACEHOLDER — KHÔNG phải hash thật, KHÔNG phải
// mật khẩu admin thật. Tài khoản admin thật tạo bằng biến môi trường
// ADMIN_EMAIL / ADMIN_PASSWORD (xem server.js).
const PLACEHOLDER_HASH = '$2y$10$PLACEHOLDER_DO_NOT_USE_IN_PROD';

const CREATED_AT = '2026-12-03T00:00:00+07:00';

// [code, group] — 17 lô T1 theo mặt bằng căn T1 Huy đã gửi.
const LOT_CODES = [
  ...[7, 8, 9, 10, 11, 12, 13].map((n) => `LK05-${String(n).padStart(2, '0')}`),
  ...[16, 17, 18, 19, 20, 21, 22].map((n) => `LK05-${String(n).padStart(2, '0')}`),
  ...[2, 3, 4].map((n) => `LK13-${String(n).padStart(2, '0')}`),
];

const lots = LOT_CODES.map((code, i) => ({
  id: i + 1,
  code,
  group: code.slice(0, 4),
  // Dải diện tích đất của căn T1: 133–148m² (theo mặt bằng T1).
  area_min: 133,
  area_max: 148,
  // Nhà thô 3 tầng, diện tích sàn 256,07m², kích thước 7m x 19m.
  build_area: 256.07,
  floors: 3,
  // Dac ta T1 (schema v2): ngang 7m x dai 19m, dien tich xay dung
  // 88,89m2, mat do xay dung 59,74–66,83%, 4PN/4WC.
  width_m: 7,
  depth_m: 19,
  build_footprint: 88.89,
  density_min: 59.74,
  density_max: 66.83,
  bedrooms: 4,
  bathrooms: 4,
  // KHÔNG lưu giá từng lô: khách liên hệ Em Hà (0935 059 036) để hỏi giá.
  direction: null,
  status: 'updating',
  description: 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.',
  created_at: CREATED_AT,
  updated_at: CREATED_AT,
}));

// password_hash là PLACEHOLDER (xem chú thích đầu file) — xem src/auth.js.
const users = [
  { id: 1, name: 'Quản trị viên', email: 'admin@emeraldbaovinh.vn', phone: 'admin', username: 'admin', password_hash: PLACEHOLDER_HASH, role: 'admin', address: null, dob: null, need: null, lot: null, locked: 0, terms_accepted: 0, terms_accepted_at: null, created_at: CREATED_AT, updated_at: CREATED_AT },
  { id: 2, name: 'Khách Test', email: 'test@emeraldbaovinh.vn', phone: '0900000001', username: '0900000001', password_hash: PLACEHOLDER_HASH, role: 'user', address: null, dob: null, need: 'Để ở', lot: 'LK05', locked: 0, terms_accepted: 1, terms_accepted_at: CREATED_AT, created_at: CREATED_AT, updated_at: CREATED_AT },
];

const siteVisits = [
  { id: 1, user_id: 2, customer_name: 'Khách Test', phone: '0900000001', email: 'test@emeraldbaovinh.vn', need: 'Đặt lịch xem đất', need_other: null, lot: 'LK05', visit_date: '2026-12-20', visit_time: '09:30:00', message: 'Lịch mẫu — xem đất lô LK05.', admin_note: null, status: 'pending', created_at: CREATED_AT, updated_at: CREATED_AT },
];

const bookings = [
  // Booking giữ chỗ mẫu: cọc 50.000.000đ, chiết khấu 2% trên giá căn
  // (giá căn chưa công bố nên discount_amount để NULL, tính khi có giá).
  { id: 1, code: 'EBV-20261203-0001', user_id: 2, lot_id: 1, customer_name: 'Khách Test', phone: '0900000001', email: 'test@emeraldbaovinh.vn', amount: 50000000, discount_percent: 2.0, discount_amount: null, status: 'pending', note: 'Booking mẫu — giữ chỗ lô LK05-07.', admin_note: null, created_at: CREATED_AT, updated_at: CREATED_AT },
];

const payments = [
  { id: 1, booking_id: 1, method: 'bank_transfer', amount: 50000000, status: 'unpaid', paid_at: null, note: 'Cọc giữ chỗ 50 triệu — chuyển khoản (VietQR) cho Em Hà, hotline 0935 059 036.', created_at: CREATED_AT },
];

module.exports = { lots, users, siteVisits, bookings, payments, PLACEHOLDER_HASH };
