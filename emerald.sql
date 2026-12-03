-- ============================================================
-- Emerald Bao Vinh — Database: emerald (SCHEMA v2 — 2026-12-03)
-- MySQL / MariaDB — utf8mb4
-- v2 them: users.username / terms_accepted / terms_accepted_at /
-- updated_at; site_visits.need_other; lots: width_m / depth_m /
-- build_footprint / density_min / density_max / bedrooms / bathrooms.
-- KHONG co cot gia. Nang cap DB da co: chay emerald-migration-v2.sql.
-- Bám đúng mẫu camping.sql của dự án camping-shop.
-- Chỉ import file này, không chạy MySQL thật trong bước này.
-- ============================================================

CREATE DATABASE IF NOT EXISTS emerald
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE emerald;

SET NAMES utf8mb4;
SET time_zone = '+07:00';

-- ============================================================
-- 1. users — người dùng
-- KHÔNG lưu mật khẩu dạng text thường. Chỉ lưu password_hash
-- bằng bcrypt / argon2.
-- password_hash bên dưới là hash bcrypt PLACEHOLDER (xem src/auth.js):
-- 2 tài khoản mẫu chỉ đăng nhập được bằng mật khẩu demo cấu hình
-- trong server (biến môi trường DEMO_PASSWORD, CHỈ DÙNG CHO DEMO —
-- không ghi mật khẩu demo vào file SQL này). Tài khoản admin thật:
-- đặt ADMIN_EMAIL / ADMIN_PASSWORD trong biến môi trường khi chạy server.
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(250) NOT NULL,
  email VARCHAR(250) NOT NULL UNIQUE,
  phone VARCHAR(15) NULL UNIQUE,
  -- Ten dang nhap: admin goc = 'admin'; user thuong mac dinh = SDT.
  username VARCHAR(50) NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(10) NOT NULL DEFAULT 'user',
  address VARCHAR(500) NULL,
  dob DATE NULL,
  need VARCHAR(100) NULL,
  lot VARCHAR(20) NULL,
  locked TINYINT(1) NOT NULL DEFAULT 0,
  -- Dong y dieu khoan khi dang ky (form demo 3 buoc, bat buoc).
  terms_accepted TINYINT(1) NOT NULL DEFAULT 0,
  terms_accepted_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_users_role CHECK (role IN ('user', 'admin'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 2. lots — lô đất (căn T1)
-- KHÔNG có cột giá: khách liên hệ Em Hà (hotline 0935 059 036) để
-- hỏi giá. Diện tích đất T1: 133–148m²; nhà thô 3 tầng,
-- diện tích sàn 256,07m², kích thước 7m x 19m (theo mặt bằng T1).
-- status: 'available' (còn) | 'reserved' (đang giữ chỗ)
--       | 'sold' (đã bán) | 'updating' (đang cập nhật)
-- ============================================================
CREATE TABLE IF NOT EXISTS lots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  `group` VARCHAR(10) NOT NULL,
  area_min DECIMAL(6,1) NULL,
  area_max DECIMAL(6,1) NULL,
  build_area DECIMAL(6,2) NULL,
  floors TINYINT NULL,
  -- Dac ta can T1 (theo mat bang T1): ngang 7m x dai 19m, dien tich
  -- xay dung 88,89m2, mat do xay dung 59,74–66,83%, 4PN/4WC.
  -- build_area = dien tich san 256,07m2; KHONG co cot gia.
  width_m DECIMAL(5,2) NULL,
  depth_m DECIMAL(5,2) NULL,
  build_footprint DECIMAL(6,2) NULL,
  density_min DECIMAL(5,2) NULL,
  density_max DECIMAL(5,2) NULL,
  bedrooms TINYINT NULL,
  bathrooms TINYINT NULL,
  direction VARCHAR(50) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'updating',
  description TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_lots_status CHECK (status IN ('available', 'reserved', 'sold', 'updating'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 3. site_visits — lịch xem đất
-- status: 'pending' (Chờ xác nhận) | 'confirmed' (Đã xác nhận)
--       | 'cancelled' (Đã hủy)
-- ============================================================
CREATE TABLE IF NOT EXISTS site_visits (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  customer_name VARCHAR(250) NOT NULL,
  phone VARCHAR(15) NOT NULL,
  email VARCHAR(250) NULL,
  need VARCHAR(100) NOT NULL DEFAULT 'Đặt lịch xem đất',
  -- Noi dung khi need = 'Khác' (toi da 200 ky tu); chip "quan tam them"
  -- tren demo KHONG luu nen khong co cot cho no.
  need_other VARCHAR(200) NULL,
  lot VARCHAR(20) NULL,
  visit_date DATE NULL,
  visit_time TIME NULL,
  message TEXT NULL,
  admin_note TEXT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_site_visits_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE SET NULL,
  CONSTRAINT chk_site_visits_status CHECK (status IN ('pending', 'confirmed', 'cancelled'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 4. bookings — booking giữ chỗ (cọc 50 triệu, CK 2%)
-- amount = tiền cọc giữ chỗ 50.000.000đ.
-- discount_percent = 2% chiết khấu trên GIÁ CĂN (khách hỏi giá qua
-- Em Hà); vì web và DB không lưu giá căn nên discount_amount luôn
-- để NULL, chỉ tính ra số tiền khi đã biết giá căn thật.
-- status: 'pending' (Chờ xác nhận) | 'confirmed' (Đã xác nhận)
--       | 'cancelled' (Đã hủy) | 'completed' (Hoàn tất)
-- ============================================================
CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  user_id INT NULL,
  lot_id INT NULL,
  customer_name VARCHAR(250) NOT NULL,
  phone VARCHAR(15) NOT NULL,
  email VARCHAR(250) NULL,
  amount DECIMAL(12,0) NOT NULL DEFAULT 50000000,
  discount_percent DECIMAL(4,2) NOT NULL DEFAULT 2.00,
  discount_amount DECIMAL(12,0) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  note TEXT NULL,
  admin_note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookings_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE SET NULL,
  CONSTRAINT fk_bookings_lot
    FOREIGN KEY (lot_id) REFERENCES lots (id)
    ON DELETE SET NULL,
  CONSTRAINT chk_bookings_status CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 5. payments — thanh toán cọc giữ chỗ
-- method: 'bank_transfer' (chuyển khoản/VietQR) | 'cash' (tiền mặt).
-- status: 'unpaid' (chưa thanh toán) | 'paid' (đã thanh toán).
-- ============================================================
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  method VARCHAR(20) NOT NULL DEFAULT 'bank_transfer',
  amount DECIMAL(12,0) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'unpaid',
  paid_at DATETIME NULL,
  note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_booking
    FOREIGN KEY (booking_id) REFERENCES bookings (id)
    ON DELETE CASCADE,
  CONSTRAINT chk_payments_method CHECK (method IN ('bank_transfer', 'cash')),
  CONSTRAINT chk_payments_status CHECK (status IN ('unpaid', 'paid'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- DỮ LIỆU MẪU
-- ============================================================

-- users mẫu (hash PLACEHOLDER — xem ghi chú ở bảng users).
INSERT INTO users (id, name, email, phone, username, password_hash, role, need, lot, terms_accepted, terms_accepted_at) VALUES
  (1, 'Quản trị viên', 'admin@emeraldbaovinh.vn', 'admin', 'admin', '$2y$10$PLACEHOLDER_DO_NOT_USE_IN_PROD', 'admin', NULL, NULL, 0, NULL),
  (2, 'Khách Test', 'test@emeraldbaovinh.vn', '0900000001', '0900000001', '$2y$10$PLACEHOLDER_DO_NOT_USE_IN_PROD', 'user', 'Để ở', 'LK05', 1, '2026-12-03 00:00:00');

-- lots mẫu: 17 lô T1 (LK05 số 7–13, 16–22; LK13 số 2, 3, 4).
-- Không lưu giá từng lô: khách liên hệ Em Hà để hỏi giá.
INSERT INTO lots (id, code, `group`, area_min, area_max, build_area, floors, width_m, depth_m, build_footprint, density_min, density_max, bedrooms, bathrooms, direction, status, description) VALUES
  (1, 'LK05-07', 'LK05', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.'),
  (2, 'LK05-08', 'LK05', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.'),
  (3, 'LK05-09', 'LK05', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.'),
  (4, 'LK05-10', 'LK05', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.'),
  (5, 'LK05-11', 'LK05', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.'),
  (6, 'LK05-12', 'LK05', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.'),
  (7, 'LK05-13', 'LK05', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.'),
  (8, 'LK05-16', 'LK05', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.'),
  (9, 'LK05-17', 'LK05', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.'),
  (10, 'LK05-18', 'LK05', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.'),
  (11, 'LK05-19', 'LK05', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.'),
  (12, 'LK05-20', 'LK05', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.'),
  (13, 'LK05-21', 'LK05', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.'),
  (14, 'LK05-22', 'LK05', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.'),
  (15, 'LK13-02', 'LK13', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.'),
  (16, 'LK13-03', 'LK13', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.'),
  (17, 'LK13-04', 'LK13', 133, 148, 256.07, 3, 7, 19, 88.89, 59.74, 66.83, 4, 4, NULL, 'updating', 'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.');

-- Lịch xem đất mẫu.
INSERT INTO site_visits (id, user_id, customer_name, phone, email, need, need_other, lot, visit_date, visit_time, message, status) VALUES
  (1, 2, 'Khách Test', '0900000001', 'test@emeraldbaovinh.vn', 'Đặt lịch xem đất', NULL, 'LK05', '2026-12-20', '09:30:00', 'Lịch mẫu — xem đất lô LK05.', 'pending');

-- Booking giữ chỗ mẫu (cọc 50 triệu, CK 2%).
INSERT INTO bookings (id, code, user_id, lot_id, customer_name, phone, email, amount, discount_percent, discount_amount, status, note) VALUES
  (1, 'EBV-20261203-0001', 2, 1, 'Khách Test', '0900000001', 'test@emeraldbaovinh.vn', 50000000, 2.00, NULL, 'pending', 'Booking mẫu — giữ chỗ lô LK05-07.');

-- Thanh toán cọc mẫu (chưa thanh toán).
INSERT INTO payments (id, booking_id, method, amount, status, note) VALUES
  (1, 1, 'bank_transfer', 50000000, 'unpaid', 'Cọc giữ chỗ 50 triệu — chuyển khoản (VietQR) cho Em Hà, hotline 0935 059 036.');
