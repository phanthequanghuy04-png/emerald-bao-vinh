# Emerald Bao Vinh — Website bán bất động sản + Backend API

Dự án Emerald Bao Vinh, Hóa Châu, Bắc TP Huế — nhà liền kề T1 (nhà thô
3 tầng, 256,07m² sàn, 4PN/4WC, đất 133–158m²), booking giữ chỗ 50 triệu
nhận chiết khấu 2%, ngân hàng MB hỗ trợ vay 70%, hotline 0935 059 036
(Em Hà). **Không có bảng giá trên web** — khách liên hệ Em Hà để hỏi giá.

Web đang chạy: https://phanthequanghuy04-png.github.io/emerald-bao-vinh/

## Kiến trúc (giống dự án camping-shop của Huy)

```
emerald-bao-vinh/
  README.md         File này
  DEPLOY.md         Hướng dẫn deploy từng bước (TiDB Cloud, Render,
                    GitHub Pages) + checklist + xử lý lỗi
  .gitignore        Không commit node_modules/, dist/, .env, *.log
  emerald.sql       Schema MySQL (DB `emerald`): users, lots,
                    site_visits, bookings, payments + dữ liệu mẫu.
  app/              Frontend Vite + React + TypeScript + Tailwind v4
    vite.config.ts  base: '/emerald-bao-vinh/' (để chạy đúng trên
                    GitHub Pages, giống camping dùng '/camping-shop/')
    vercel.json     Dự phòng deploy Vercel: build ra dist/, mọi route
                    về /index.html (copy mẫu camping, không đổi gì)
    src/            Code React: trang chủ, các landing page, đăng nhập /
                    đăng ký, Profile, trang Admin, đặt lịch xem đất,
                    quỹ căn, máy tính vay MB 70%
  server/           Backend Node + Express (cổng 3001)
    server.js       Khởi động HTTP server + tạo admin từ biến môi trường
    api/index.js    Entry serverless cho Vercel
    src/app.js      Toàn bộ route API
    src/db.js       Pool MySQL + chế độ fallback
    src/store.js    Kho dữ liệu trong bộ nhớ (chế độ fallback)
    src/seed.js     Dữ liệu mẫu sao chép từ emerald.sql
    src/auth.js     bcrypt + JWT + middleware requireAuth/requireAdmin
    src/utils.js    Tìm kiếm không dấu, lọc lô đất
    .env.example    Mẫu cấu hình
    render.yaml     Deploy backend lên Render gói free (Blueprint)
    vercel.json     Dự phòng deploy Vercel: /api/* → /api/index
```

Tài khoản và lịch đặt/booking đồng bộ mọi máy khi backend chạy thật
(MySQL). Không có thứ của shop bán hàng: không giỏ hàng, không mua
ngay, không đánh giá sản phẩm, không mã giảm giá.

## Chạy local

### Frontend (Vite + React, cổng 5173)

```bash
cd app
npm install
npm run dev      # http://localhost:5173
npm run build    # build production: tsc + vite build → ra thư mục dist/
npm run preview  # chạy thử bản build trong dist/
```

### Backend/API (server Node + Express, cổng 3001, chế độ fallback, không cần MySQL)

```bash
cd server
npm install
npm start              # http://localhost:3001
curl http://localhost:3001/api/health
```

Web mặc định thử nối backend tại
`https://emerald-bao-vinh-api.onrender.com` — khi chưa deploy thì tự
fallback về localStorage. Muốn trỏ web về backend local, mở DevTools
trên trang web và chạy:

```js
localStorage.setItem('ebv_api_url', 'http://localhost:3001')
```

Muốn tắt hẳn API (chỉ dùng localStorage): đặt giá trị trên thành `''`.

### Chạy local với MySQL thật

```bash
# 1. Tạo DB + import dữ liệu mẫu
mysql -u root -p < emerald.sql
# 2. Cấu hình server
cd server && cp .env.example .env   # sửa DB_USER/DB_PASSWORD/JWT_SECRET
npm start
```

Chi tiết endpoint và cấu hình xem `server/README.md`.

## Deploy — 100% miễn phí vĩnh viễn

Frontend ở **GitHub Pages**, backend ở **Render gói free**, database
MySQL ở **TiDB Cloud Starter** — cả ba đều free vĩnh viễn, không cần
thẻ. **KHÔNG dùng Railway** (gói free quá nhỏ và hay đổi).

| Tầng | Dịch vụ | Gói free |
| --- | --- | --- |
| Frontend | GitHub Pages | Build `app/` ra `dist/` (`base: '/emerald-bao-vinh/'`), deploy bằng workflow `.github/workflows/pages.yml` khi push lên `main` — giống camping |
| Backend | Render (service `emerald-bao-vinh-api`) | Free vĩnh viễn: 750 giờ/tháng, ngủ sau 15 phút không có traffic, lần gọi đầu sau lúc ngủ chờ khoảng 1 phút |
| Database | TiDB Cloud Starter (tương thích MySQL) | Free vĩnh viễn: 5 GiB + 50 triệu Request Units/tháng, không cần thẻ; hết hạn mức chỉ khóa kết nối mới đến đầu tháng sau, không tính phí. Cổng **4000**, bắt buộc TLS (`?ssl=true`), username có prefix của instance (vd `abc123.root`) |

### 3 bước chính (chi tiết từng bước xem `DEPLOY.md`)

1. **TiDB Cloud** — tạo tài khoản tại https://tidbcloud.com → tạo
   Cluster Serverless (gói Starter) → đặt mật khẩu root → mở SQL Editor,
   chạy toàn bộ file `emerald.sql` để tạo DB `emerald` + 5 bảng + dữ
   liệu mẫu. Lấy chuỗi kết nối MySQL của cluster (dạng
   `mysql://<cluster-id>.root:<mật khẩu>@<host>:4000/test`).
2. **Render** — Render Dashboard → New → Blueprint → chọn repo
   `emerald-bao-vinh` → Render tự tạo service `emerald-bao-vinh-api`
   từ `server/render.yaml`. Trong Dashboard của service, đặt các biến
   môi trường:
   - `DATABASE_URL` = chuỗi kết nối TiDB Cloud ở bước 1, sửa database
     thành `emerald` và **thêm `?ssl=true` vào cuối** (vd
     `mysql://abc123.root:<mật khẩu>@<host>:4000/emerald?ssl=true`),
     hoặc đặt riêng `DB_HOST` / `DB_PORT=4000` / `DB_USER` (kèm prefix
     cluster) / `DB_PASSWORD` / `DB_NAME=emerald` / `DB_SSL=true`.
   - `JWT_SECRET` = một chuỗi bí mật dài tự chọn (đừng dùng giá trị mẫu).
   - `ADMIN_EMAIL` = `admin@emeraldbaovinh.vn`,
     `ADMIN_PASSWORD` = mật khẩu admin thật (server tự tạo tài khoản
     admin bằng bcrypt khi khởi động).
3. **Kiểm tra** — mở `https://emerald-bao-vinh-api.onrender.com/api/health`
   — phải trả `{"ok":true,"mode":"mysql",...}`. Lưu ý Render gói free
   ngủ sau 15 phút không có traffic, lần gọi đầu sau lúc ngủ có thể
   chờ khoảng 1 phút; web đã có cơ chế fallback localStorage nên khách
   vẫn dùng được trong lúc chờ backend thức dậy. **Web tự nối API**:
   frontend mặc định đã trỏ đúng địa chỉ Render trên; chỉ cần tải lại
   trang web là đăng nhập/đăng ký/đặt lịch sẽ đi qua API và đồng bộ
   mọi máy.

## Bảo mật — đọc kỹ

- Tài khoản mẫu trong `emerald.sql` dùng hash PLACEHOLDER và mật khẩu
  demo `123456` (CHỈ DÙNG CHO DEMO, giống camping). Đổi mật khẩu admin
  thật bằng `ADMIN_PASSWORD` ngay khi deploy; tài khoản đăng ký mới qua
  API đã được hash bcrypt thật.
- `JWT_SECRET` phải đổi thành chuỗi bí mật riêng khi chạy production.
- File web tĩnh cũ (`index.html` bản trước) vẫn chứa mã băm SHA-256 của
  tài khoản admin/test local (dùng cho chế độ fallback offline) — đó là
  giới hạn của web tĩnh, chỉ dùng để demo trên cùng một máy. Khi backend
  chạy, đăng nhập đi qua API + bcrypt + JWT nên an toàn hơn.
- **Không ghi mật khẩu thật vào file nào trong repo** (kể cả
  `DEPLOY.md`): mật khẩu chỉ đặt trong Dashboard của TiDB Cloud /
  Render. File `.env` không commit lên git (đã có trong `.gitignore`).
