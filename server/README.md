# Emerald Bao Vinh — Backend API

Backend Node.js + Express nối web tĩnh Emerald (`index.html`) với DB
MySQL `emerald` (5 bảng trong `../emerald.sql`). Khi MySQL chưa chạy
được, server tự chuyển sang **chế độ fallback** (dữ liệu mẫu trong bộ
nhớ, sao chép đúng `emerald.sql`) để frontend vẫn gọi API được.

Bám đúng kiến trúc dự án camping-shop (`server/` của repo camping-shop).

## Chạy

```bash
cd server
npm install
cp .env.example .env   # sửa DB_USER/DB_PASSWORD/JWT_SECRET nếu cần
npm start              # http://localhost:3001
```

Kiểm tra nhanh: `curl http://localhost:3001/api/health` — trường `mode`
cho biết đang dùng `mysql` hay `fallback`. Sau khi cài xong MySQL +
import `../emerald.sql`, chỉ cần khởi động lại server là dùng DB thật
(không cần sửa code).

## Cấu hình (.env)

| Biến | Mặc định | Ghi chú |
| --- | --- | --- |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3306` | MySQL local |
| `DB_USER` / `DB_PASSWORD` | `root` / _(trống)_ | Theo máy hiện tại |
| `DB_NAME` | `emerald` | |
| `PORT` | `3001` | |
| `JWT_SECRET` | `dev-only-change-me…` | **Đổi khi chạy production** |
| `JWT_EXPIRES_IN` | `7d` | |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | _(trống)_ | Đặt thì server tự tạo/cập nhật tài khoản admin thật bằng bcrypt |
| `DEMO_PASSWORD` | `123456` | Mật khẩu demo cho 2 tài khoản mẫu (CHỈ DÙNG CHO DEMO) |

## Endpoints

| Method | Endpoint | Ghi chú |
| --- | --- | --- |
| GET | `/api/health` | `{ ok, mode: 'mysql' \| 'fallback', db }` |
| GET | `/api/lots?q=&group=&status=` | Lô đất (mã lô, diện tích, số tầng, hướng, trạng thái); `q` tìm không dấu; không có giá — khách hỏi giá qua Em Hà |
| GET | `/api/lots/:code` | 1 lô, vd `LK05-07` |
| POST | `/api/auth/register` | `{ name, phone, email, password, address?, dob?, need?, lot? }` → hash bcrypt thật, trả `{ user, token }` |
| POST | `/api/auth/login` | `{ identifier (email hoặc SĐT/tên đăng nhập), password }` → `{ user, token }` |
| GET | `/api/auth/me` | Cần `Authorization: Bearer <token>` |
| PATCH | `/api/auth/me` | Tự cập nhật hồ sơ: chỉ `name/address/dob/need/lot` (không đổi email/phone/role) |
| POST | `/api/auth/register` | *(cập nhật v2)* thêm `confirm_password` (phải khớp `password`) + `terms_accepted=true` bắt buộc; `username` mặc định = SĐT |
| POST | `/api/auth/change-password` | `{ current_password, new_password }` |
| POST | `/api/site-visits` | Đặt lịch xem đất (cần đăng nhập) |
| GET | `/api/site-visits/mine` | Lịch của chính mình |
| PATCH | `/api/site-visits/:id` | Sửa ngày/giờ/lô/ghi chú hoặc hủy lịch của mình |
| POST | `/api/bookings` | Giữ chỗ: cọc 50.000.000đ, CK 2% (tính trên giá căn khi có giá) |
| GET | `/api/bookings/mine` | Booking của chính mình |
| GET | `/api/bookings/:code` | 1 booking, vd `EBV-20261203-0001` |
| GET | `/api/admin/stats` | Tổng quan số liệu (admin) |
| GET | `/api/admin/users` | Danh sách tài khoản (admin) |
| PATCH | `/api/admin/users/:id` | Đổi vai trò / khóa tài khoản (admin) |
| DELETE | `/api/admin/users/:id` | Xóa tài khoản (admin; không xóa admin gốc, không xóa chính mình) |
| GET | `/api/admin/site-visits?q=&status=&date=` | Mọi lịch đặt (admin) |
| PATCH | `/api/admin/site-visits/:id` | Đổi ngày/giờ/trạng thái/ghi chú (admin) |
| GET | `/api/admin/bookings` | Mọi booking (admin) |
| PATCH | `/api/admin/bookings/:id` | Đổi trạng thái/ghi chú booking (admin); xác nhận → lô chuyển sang giữ chỗ |
| GET/POST/PATCH/DELETE | `/api/admin/lots` | CRUD lô đất (admin); GET trả thêm `total`; lô có thêm cột đặc tả T1 (`width_m/depth_m/build_footprint/density_min/density_max/bedrooms/bathrooms`) |
| GET | `/api/admin/users/:id` | Chi tiết 1 tài khoản kèm danh sách lịch xem đất của họ |
| GET | `/api/admin/users/export` | CSV tài khoản (BOM UTF-8, 11 cột), cùng bộ lọc `q/role` như list |
| GET | `/api/admin/site-visits/export` | CSV lịch xem đất (BOM UTF-8, 11 cột), cùng bộ lọc `q/status/date` như list |
| GET | `/api/admin/payments?booking_id=&status=` | Danh sách thanh toán cọc (admin) |
| PATCH | `/api/admin/payments/:id` | Đổi `method/status/paid_at/note` của thanh toán (admin) |

## Schema v2 (2026-12-03)

- `users`: thêm `username` (UNIQUE, admin=`admin`, user thường mặc định = SĐT), `terms_accepted` + `terms_accepted_at`, `updated_at`. Role chỉ `user`/`admin` (`customer` cũ được coi như `user`).
- `site_visits`: thêm `need_other VARCHAR(200)` (nội dung khi `need='Khác'`); `need` thuộc 12 giá trị tiếng Việt trên form demo; `lot` thuộc `Chưa chọn lô cụ thể/LK05/LK13/Căn T1 khác`.
- `lots`: thêm `width_m/depth_m/build_footprint/density_min/density_max/bedrooms/bathrooms` (T1: 7×19m, 88,89m², 59,74–66,83%, 4PN/4WC). Không có cột giá.
- `bookings`/`payments`: giữ nguyên cột. Mã booking sinh theo ngày giờ Việt Nam (+07:00) ở cả 2 nhánh MySQL/fallback.
- Nâng cấp DB đã có: chạy `../emerald-migration-v2.sql` (chưa chạy lên TiDB thật). Import mới: dùng `../emerald.sql` (đã là schema v2 đầy đủ).

## Còn thiếu / chưa xong

- **Hash mật khẩu mẫu chưa phải hash thật**: `password_hash` trong
  `emerald.sql` vẫn là placeholder `$2y$10$PLACEHOLDER…`. Login tài khoản
  mẫu tạm chấp nhận mật khẩu demo `123456` và trả về `demo: true` (xem
  `src/auth.js`). Muốn tài khoản admin thật: đặt `ADMIN_EMAIL` /
  `ADMIN_PASSWORD` trong biến môi trường — server tự tạo hash bcrypt thật
  khi khởi động. Tài khoản đăng ký mới qua API đã được hash bcrypt thật.
- **JWT còn đơn giản**: token lưu ở `localStorage` phía frontend, chưa có
  refresh token / httpOnly cookie / đăng xuất phía server.
- **Chưa có**: phân trang, giới hạn tốc độ (rate limit), gửi SMS/Zalo
  thông báo (theo yêu cầu: đặt lịch không qua SMS).

## Cấu trúc

```
server/
  server.js        Khởi động HTTP server + tạo admin từ biến môi trường
  api/index.js     Entry serverless cho Vercel
  src/app.js       Express app + toàn bộ route
  src/db.js        Pool MySQL + phát hiện chế độ fallback
  src/store.js     Kho dữ liệu trong bộ nhớ (chế độ fallback)
  src/seed.js      Dữ liệu mẫu sao chép từ emerald.sql
  src/auth.js      bcrypt + JWT + middleware requireAuth/requireAdmin
  src/utils.js     Tìm kiếm không dấu, lọc lô đất
  .env.example     Mẫu cấu hình
```
