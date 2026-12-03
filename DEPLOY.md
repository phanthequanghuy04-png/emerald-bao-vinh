# DEPLOY — Emerald Bao Vinh

Hướng dẫn deploy từng bước cho Huy. Toàn bộ phương án **100% miễn phí
vĩnh viễn, không cần thẻ**: frontend **GitHub Pages**, backend **Render
gói free**, database **TiDB Cloud Starter** (tương thích MySQL).
**KHÔNG dùng Railway** (gói free quá nhỏ và hay đổi).

> **Quy tắc an toàn:** file này **không chứa mật khẩu thật**. Mật khẩu
> chỉ đặt trong Dashboard của TiDB Cloud / Render, không ghi vào repo,
> không gửi qua chat. File `.env` không commit lên git (đã có trong
> `.gitignore`).

Tổng quan 3 tầng (giống cách dự án camping-shop làm, chỉ đổi database
sang TiDB Cloud và đổi tên service):

| Tầng | Dịch vụ | Địa chỉ sau deploy |
| --- | --- | --- |
| Frontend | GitHub Pages | https://phanthequanghuy04-png.github.io/emerald-bao-vinh/ |
| Backend | Render, service `emerald-bao-vinh-api` | https://emerald-bao-vinh-api.onrender.com |
| Database | TiDB Cloud Starter, DB `emerald` | Chỉ backend nối tới, không mở public |

---

## Bước 0 — Chuẩn bị

Cần có:

- [ ] Tài khoản GitHub `phanthequanghuy04-png`, repo `emerald-bao-vinh`
      (nhánh `main`) đã có đủ code: `app/`, `server/`, `emerald.sql`,
      `server/render.yaml`.
- [ ] Tài khoản TiDB Cloud (đăng ký miễn phí tại
      https://tidbcloud.com, không cần thẻ).
- [ ] Tài khoản Render (đăng ký miễn phí tại https://render.com,
      nên đăng nhập bằng GitHub để chọn repo cho nhanh).

Thứ tự làm: **TiDB trước → Render sau → kiểm tra → GitHub Pages tự
deploy khi push code**. Backend phải có database trước thì lần chạy đầu
mới lên chế độ `mysql` thay vì `fallback`.

---

## Bước 1 — Database: TiDB Cloud Starter

Render **không có MySQL** (chỉ có PostgreSQL) nên database đặt ở TiDB
Cloud. Gói Starter free vĩnh viễn: **5 GiB dung lượng + 50 triệu
Request Units/tháng**, không cần thẻ; hết hạn mức thì chỉ khóa kết nối
mới đến đầu tháng sau, không tính phí.

1. Đăng nhập https://tidbcloud.com → **Create Cluster** → chọn loại
   **Serverless**, gói **Starter** (free).
2. Đặt **mật khẩu root** cho cluster (mật khẩu mạnh, ghi vào trình quản
   lý mật khẩu của Huy — **không ghi vào repo**). Ghi nhớ **Cluster ID**
   (dãy ký tự ở đầu tên cluster, vd `abc123`).
3. Mở cluster → **Connect** → chọn **MySQL** / **General** → copy
   **chuỗi kết nối** (dạng
   `mysql://<cluster-id>.root:<mật khẩu>@<host>:4000/test`).
   Lưu ý 3 điểm khác MySQL thường, nhớ kỹ:
   - **Cổng 4000** (không phải 3306).
   - **Bắt buộc TLS** — chuỗi kết nối phải có `?ssl=true` ở cuối.
   - **Username có prefix** `<cluster-id>.` — vd `abc123.root`, không
     phải `root` trần.
4. Import dữ liệu: mở **SQL Editor** của cluster (hoặc dùng MySQL
   client với chuỗi kết nối trên) → mở file `emerald.sql` trong repo →
   chạy **toàn bộ nội dung file**. File tự tạo DB `emerald` + 5 bảng
   (`users`, `lots`, `site_visits`, `bookings`, `payments`) + dữ liệu mẫu.
5. Kiểm tra trong SQL Editor:

   ```sql
   USE emerald;
   SHOW TABLES;                  -- phải có đủ 5 bảng
   SELECT COUNT(*) FROM lots;    -- phải ra 17
   SELECT COUNT(*) FROM users;   -- phải ra 2
   ```

   Nếu `SHOW TABLES` thiếu bảng, chạy lại `emerald.sql` từ đầu và đọc
   kỹ thông báo lỗi (thường do chạy thiếu đoạn cuối file).
6. Chuẩn bị chuỗi kết nối cho bước 2: lấy chuỗi ở bước 3, sửa database
   `test` thành `emerald` và thêm `?ssl=true`:

   ```
   mysql://<cluster-id>.root:<mật khẩu>@<host>:4000/emerald?ssl=true
   ```

---

## Bước 2 — Backend: Render (gói free)

Gói free vĩnh viễn: **750 giờ/tháng** (đủ chạy 1 service 24/7),
**ngủ sau 15 phút không có traffic**, lần gọi đầu sau lúc ngủ chờ
khoảng **1 phút** để service thức dậy.

File `server/render.yaml` trong repo là **Render Blueprint** — Render
tự tạo service từ file này (giống camping-shop đặt `render.yaml`
trong `server/`). Nội dung chính: service `emerald-bao-vinh-api`,
`rootDir: server`, `buildCommand: npm install`,
`startCommand: node server.js`, `plan: free`,
`healthCheckPath: /api/health`.

1. Render Dashboard → **New → Blueprint** → chọn repo
   `emerald-bao-vinh` (nhánh `main`).
   - Render đọc `server/render.yaml` và tạo service
     `emerald-bao-vinh-api`. Nếu Render báo không tìm thấy blueprint,
     kiểm tra file có ở đúng `server/render.yaml` trên nhánh `main`
     rồi thử lại — **đừng tạo database trên Render** cho dự án này.
2. Trong Dashboard của service vừa tạo → **Environment** → đặt các
   biến môi trường sau (Render không đọc file `.env` trong repo):

   | Biến | Giá trị |
   | --- | --- |
   | `DATABASE_URL` | Chuỗi TiDB ở bước 1.6 (đã sửa `emerald` + `?ssl=true`) |
   | `JWT_SECRET` | Một chuỗi bí mật dài tự chọn (đừng dùng giá trị mẫu trong `.env.example`) |
   | `ADMIN_EMAIL` | `admin@emeraldbaovinh.vn` |
   | `ADMIN_PASSWORD` | Mật khẩu admin thật (server tự tạo tài khoản admin bằng bcrypt khi khởi động) |

   Cách khác (nếu không dùng `DATABASE_URL`): đặt riêng từng biến
   `DB_HOST` (host TiDB) / `DB_PORT=4000` / `DB_USER` (kèm prefix
   cluster, vd `abc123.root`) / `DB_PASSWORD` / `DB_NAME=emerald` /
   `DB_SSL=true`. `DATABASE_URL` được ưu tiên hơn các biến `DB_*`
   (xem `server/src/db.js`).
3. Bấm **Manual Deploy → Deploy latest commit** (hoặc đợi Render tự
   deploy). Chờ build xong, trạng thái service chuyển **Live**.
4. Kiểm tra:

   ```bash
   curl https://emerald-bao-vinh-api.onrender.com/api/health
   ```

   Phải trả `{"ok":true,"mode":"mysql",...}`.
   - `mode: "mysql"` = đã nối TiDB thành công. ✔
   - `mode: "fallback"` = chưa nối được DB (xem mục Xử lý lỗi bên
     dưới) — web vẫn chạy được nhờ fallback, nhưng tài khoản/booking
     không đồng bộ mọi máy.

---

## Bước 3 — Frontend: GitHub Pages

Frontend là app Vite + React + TypeScript (`app/`,
`vite.config.ts` đặt `base: '/emerald-bao-vinh/'` để chạy đúng dưới
đường dẫn con của GitHub Pages — giống camping dùng
`base: '/camping-shop/'`). Build ra `dist/`, deploy bằng workflow
GitHub Actions.

**Cách camping làm** (file duy nhất `.github/workflows/pages.yml`):

1. Workflow chạy khi **push lên nhánh `main`** (và khi bấm chạy tay
   `workflow_dispatch`).
2. Job `build` (chạy trên `ubuntu-latest`):
   - `Checkout` code (`actions/checkout@v4`).
   - `Setup Node` 24, cache npm theo `app/package-lock.json`
     (`actions/setup-node@v4`).
   - `Install dependencies`: `npm ci` trong thư mục `app/`.
   - `Build`: `npm run build` trong thư mục `app/` — kèm biến môi
     trường build-time (camping truyền `VITE_API_URL` là URL backend
     Vercel của họ; **Emerald truyền
     `VITE_API_URL=https://emerald-bao-vinh-api.onrender.com`**).
     Đã kiểm chứng trong code app: `app/src/lib/api.ts` đọc
     `import.meta.env.VITE_API_URL`, mặc định về URL Render trên khi
     không có biến này, nên truyền biến ở bước build là đúng.
   - `Upload artifact`: đẩy thư mục `app/dist` lên
     (`actions/upload-pages-artifact@v3`).
3. Job `deploy` (chạy sau `build`, môi trường `github-pages`):
   `Deploy to GitHub Pages` (`actions/deploy-pages@v4`).

**Để bật:**

1. Thêm file `.github/workflows/pages.yml` vào repo theo đúng mẫu
   trên (đổi `VITE_API_URL` thành URL Render của Emerald, bỏ các biến
   `VITE_BANK_*` của camping — Emerald không có).
2. Vào repo → **Settings → Pages → Build and deployment → Source:
   GitHub Actions**.
3. Push code lên nhánh `main` (hoặc bấm **Run workflow** tay) → chờ
   Actions chạy xong → mở
   https://phanthequanghuy04-png.github.io/emerald-bao-vinh/
4. **Web tự nối API:** frontend mặc định đã trỏ đúng địa chỉ Render;
   chỉ cần tải lại trang là đăng nhập/đăng ký/đặt lịch xem đất sẽ đi
   qua API và đồng bộ mọi máy. Muốn trỏ web về backend local để test,
   mở DevTools và chạy
   `localStorage.setItem('ebv_api_url', 'http://localhost:3001')`.

---

## Checklist kiểm tra sau deploy

- [ ] `GET https://emerald-bao-vinh-api.onrender.com/api/health` trả
      `{"ok":true,"mode":"mysql",...}` (không phải `fallback`).
- [ ] Web GitHub Pages tải được, đúng base `/emerald-bao-vinh/`
      (không lỗi 404 tài nguyên tĩnh).
- [ ] Đăng ký tài khoản mới trên web → đăng xuất → đăng nhập lại được
      (đi qua API, token JWT).
- [ ] Đặt lịch xem đất → vào trang Admin thấy lịch mới (đồng bộ qua
      DB, không chỉ lưu localStorage).
- [ ] Đăng nhập admin `admin@emeraldbaovinh.vn` → trang Admin hiện
      danh sách tài khoản (có tài khoản `test@emeraldbaovinh.vn`) và
      17 lô đất.
- [ ] Tắt mạng backend (hoặc chờ Render ngủ) → web vẫn dùng được nhờ
      fallback localStorage, và tự nối lại API khi backend thức dậy.

---

## Xử lý lỗi thường gặp

### 1. Lần gọi API đầu tiên chậm / timeout (~1 phút)

**Nguyên nhân:** Render gói free **ngủ sau 15 phút không có traffic**.
**Cách xử lý:** đây là hành vi bình thường của gói free, không phải
lỗi. Gọi lại lần nữa (sau khi service thức dậy) sẽ nhanh. Web đã có
fallback localStorage nên khách vẫn dùng được trong lúc chờ. Muốn hết
ngủ hẳn phải lên gói trả phí — **không làm**, vì Huy chốt dùng free
vĩnh viễn.

### 2. `/api/health` trả `mode: "fallback"` thay vì `"mysql"`

Backend chạy nhưng **không nối được TiDB**. Kiểm tra theo thứ tự:

1. Trong Render → service → **Logs**: tìm dòng lỗi `[db] ...` lúc
   khởi động — thường ghi rõ lý do (sai host, sai user, TLS...).
2. `DATABASE_URL` đã đúng dạng chưa:
   `mysql://<cluster-id>.root:<mật khẩu>@<host>:4000/emerald?ssl=true`
   — kiểm tra từng điểm: database là `emerald` (không phải `test`),
   có `?ssl=true` ở cuối, username có prefix `<cluster-id>.`, cổng
   `4000`. Mật khẩu có ký tự đặc biệt (`@`, `/`, `?`, `#`...) phải
   encode URL (vd `@` → `%40`) hoặc đặt bằng biến `DB_PASSWORD`
   riêng thay vì nhét vào URL.
3. Nếu dùng biến `DB_*` riêng lẻ: `DB_PORT` phải là `4000`,
   `DB_SSL=true`, `DB_USER` kèm prefix cluster.
4. Kiểm tra TiDB: cluster còn hoạt động không, đã import
   `emerald.sql` chưa (chạy lại 5 câu kiểm tra ở bước 1.5).
5. Sau khi sửa biến môi trường, bấm **Manual Deploy → Deploy latest
   commit** để Render chạy lại với biến mới (đổi biến không tự
   restart service ngay).

### 3. TiDB hết hạn mức (50 triệu Request Units/tháng hoặc 5 GiB)

**Dấu hiệu:** API đang chạy tốt bỗng trả `fallback`, log báo lỗi kết
nối TiDB, vào TiDB Cloud thấy cluster báo hết quota.
**Cách xử lý:** TiDB Starter **không tính phí vượt mức** — chỉ khóa
kết nối mới đến **đầu tháng sau** (khi quota reset). Trong lúc chờ:
web vẫn dùng được nhờ fallback localStorage (dữ liệu chỉ lưu trên
từng máy, không đồng bộ). Sang tháng sau quota tự reset, không cần
làm gì thêm. Nếu hết hạn mức lặp lại nhiều tháng, cân nhắc tối ưu
số lần gọi API hoặc nâng gói TiDB — quyết định sau, không đổi trong
đợt deploy này.

### 4. Render build lỗi / service không Live

1. Đọc log build trong Render Dashboard: thường do `npm install`
   lỗi (xem `server/package.json` có thiếu dependency không) hoặc
   `startCommand` sai (phải là `node server.js`, chạy trong
   `rootDir: server`).
2. Kiểm tra `server/render.yaml` có đúng trên nhánh `main` không
   (service `emerald-bao-vinh-api`, `healthCheckPath: /api/health`).
   Sửa file → push → Render tự deploy lại (Blueprint).
3. Nếu service báo **Unhealthy**: `healthCheckPath` phải trả HTTP 200
   — kiểm tra `/api/health` bằng `curl` (xem bước 2.4).

### 5. Web GitHub Pages trắng trang / 404 tài nguyên

1. Kiểm tra workflow `.github/workflows/pages.yml` đã chạy thành
   công chưa (tab **Actions** của repo). Lỗi hay gặp: `npm ci` lỗi
   (do `app/package-lock.json` lệch `package.json`), `npm run build`
   lỗi TypeScript.
2. Kiểm tra `app/vite.config.ts` có `base: '/emerald-bao-vinh/'`
   không — sai base thì trang trắng vì không tải được JS/CSS.
3. Kiểm tra **Settings → Pages → Source** đã là **GitHub Actions**
   chưa (không phải "Deploy from a branch").

### 6. Đăng nhập báo sai mật khẩu dù tài khoản đúng

- Tài khoản mẫu trong `emerald.sql` dùng hash PLACEHOLDER, chỉ đăng
  nhập bằng mật khẩu demo `123456` (CHỈ DÙNG CHO DEMO). Tài khoản
  admin thật phải tạo bằng `ADMIN_EMAIL` / `ADMIN_PASSWORD` trong
  biến môi trường Render (xem bước 2.2) — server tự tạo hash bcrypt
  thật khi khởi động.
- Tài khoản đăng ký mới qua API đã được hash bcrypt thật, đăng nhập
  bình thường.

---

## Tài liệu liên quan

- `README.md` — giới thiệu dự án, kiến trúc, cách chạy local, tóm tắt deploy.
- `server/README.md` — chi tiết endpoint API và cấu hình `.env`.
- `server/render.yaml` — Blueprint Render (service
  `emerald-bao-vinh-api`).
- `emerald.sql` — schema + dữ liệu mẫu (5 bảng, 17 lô, 2 tài khoản mẫu).
