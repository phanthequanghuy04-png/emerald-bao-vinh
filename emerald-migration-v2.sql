-- ============================================================
-- Emerald Bao Vinh — Migration v1 -> v2 (TiDB Cloud / MySQL)
-- CHUA chay len DB that. Chay THU TU sau khi code v2 da deploy:
--   1. mysql < emerald-migration-v2.sql   (hoac chay tung khoi trong
--      TiDB Cloud SQL Editor, theo thu tu trong file)
--   2. Kiem tra: dang nhap admin + Khach Test bang mat khau demo
--      123456 van duoc (xem muc 5).
-- Tuong thich chay lai: cac ALTER dung IF NOT EXISTS (TiDB ho tro).
-- KHONG sua password_hash, KHONG xoa du lieu, KHONG them cot gia.
-- ============================================================

USE emerald;

SET NAMES utf8mb4;
SET time_zone = '+07:00';

-- ------------------------------------------------------------
-- 1. users: username / terms / updated_at
-- ------------------------------------------------------------
-- LUU Y TiDB: khong cho UNIQUE noi tuyen trong ADD COLUMN, nen tach
-- thanh ADD UNIQUE INDEX rieng o cuoi khoi 1 (da chay that 14:23
-- 2026-12-03, ket qua tuong duong).
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS username VARCHAR(50) NULL,
  ADD COLUMN IF NOT EXISTS terms_accepted TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS terms_accepted_at DATETIME NULL,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- Chuan hoa du lieu cu:
-- - username mac dinh = SDT (admin goc giu 'admin' neu phone='admin').
UPDATE users SET username = 'admin' WHERE username IS NULL AND phone = 'admin';
UPDATE users SET username = phone WHERE username IS NULL AND phone IS NOT NULL AND phone <> '';
-- - Role cu 'customer' (neu con sot) coi nhu 'user'.
UPDATE users SET role = 'user' WHERE role = 'customer';
-- - Tinh duy nhat cua username (TiDB: tach thanh lenh rieng).
ALTER TABLE users ADD UNIQUE INDEX uk_users_username (username);

-- ------------------------------------------------------------
-- 2. site_visits: need_other (noi dung khi need = 'Khác', <=200 ky tu)
-- ------------------------------------------------------------
ALTER TABLE site_visits
  ADD COLUMN IF NOT EXISTS need_other VARCHAR(200) NULL;

-- ------------------------------------------------------------
-- 3. lots: cac cot dac ta can T1 (deu NULL duoc, khong co cot gia)
-- ------------------------------------------------------------
ALTER TABLE lots
  ADD COLUMN IF NOT EXISTS width_m DECIMAL(5,2) NULL,
  ADD COLUMN IF NOT EXISTS depth_m DECIMAL(5,2) NULL,
  ADD COLUMN IF NOT EXISTS build_footprint DECIMAL(6,2) NULL,
  ADD COLUMN IF NOT EXISTS density_min DECIMAL(5,2) NULL,
  ADD COLUMN IF NOT EXISTS density_max DECIMAL(5,2) NULL,
  ADD COLUMN IF NOT EXISTS bedrooms TINYINT NULL,
  ADD COLUMN IF NOT EXISTS bathrooms TINYINT NULL;

-- Cap nhat dac ta T1 cho 17 lo mau (ngang 7m x dai 19m, xay dung
-- 88,89m2, mat do 59,74–66,83%, 4PN/4WC). Chi cap nhat lo chua co
-- gia tri (khong ghi de lo nao admin da sua tay).
UPDATE lots
  SET width_m = 7, depth_m = 19, build_footprint = 88.89,
      density_min = 59.74, density_max = 66.83,
      bedrooms = 4, bathrooms = 4
  WHERE width_m IS NULL AND code LIKE 'LK%';

-- ------------------------------------------------------------
-- 4. Seed lai (chi them neu chua co — khong ghi de tai khoan that)
-- INSERT IGNORE: trung id/email/phone thi bo qua, nen tai khoan
-- admin that (tao bang ADMIN_EMAIL/ADMIN_PASSWORD) va tai khoan
-- nguoi dung that KHONG bi thay doi mat khau.
-- ------------------------------------------------------------
INSERT IGNORE INTO users (id, name, email, phone, username, password_hash, role, need, lot, terms_accepted, terms_accepted_at) VALUES
  (1, 'Quản trị viên', 'admin@emeraldbaovinh.vn', 'admin', 'admin', '$2y$10$PLACEHOLDER_DO_NOT_USE_IN_PROD', 'admin', NULL, NULL, 0, NULL),
  (2, 'Khách Test', 'test@emeraldbaovinh.vn', '0900000001', '0900000001', '$2y$10$PLACEHOLDER_DO_NOT_USE_IN_PROD', 'user', 'Để ở', 'LK05', 1, '2026-12-03 00:00:00');

INSERT IGNORE INTO lots (id, code, `group`, area_min, area_max, build_area, floors, width_m, depth_m, build_footprint, density_min, density_max, bedrooms, bathrooms, direction, status, description) VALUES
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

-- ------------------------------------------------------------
-- 5. Kiem tra sau migration (chay rieng, khong anh huong du lieu)
--    - SHOW COLUMNS FROM users;            -- phai co username, terms_accepted, terms_accepted_at, updated_at
--    - SHOW COLUMNS FROM site_visits;      -- phai co need_other
--    - SHOW COLUMNS FROM lots;             -- phai co width_m, depth_m, build_footprint, density_min, density_max, bedrooms, bathrooms
--    - SELECT id, name, username, role FROM users WHERE id IN (1, 2);
--    - Dang nhap web bang admin@emeraldbaovinh.vn / 123456 va
--      test@emeraldbaovinh.vn / 123456: ca hai phai vao duoc.
--      Ly do giu duoc dang nhap: migration KHONG dong vao
--      password_hash — 2 tai khoan mau van dung hash PLACEHOLDER
--      nen server chap nhan mat khau demo DEMO_PASSWORD=123456
--      (xem server/src/auth.js). Tai khoan admin that (bcrypt tu
--      ADMIN_PASSWORD) cung khong bi dong toi.
-- ------------------------------------------------------------
