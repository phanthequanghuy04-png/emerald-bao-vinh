# Emerald Bao Vinh — Frontend (Vite + React + TypeScript + Tailwind v4)

Viết lại web tĩnh Emerald Bao Vinh (v22) bằng React, bám đúng kiến trúc
dự án camping-shop của Huy: frontend `app/`, backend `server/` (Express +
MySQL, thư mục riêng), deploy frontend lên GitHub Pages.

## Chạy local

```bash
cd app
npm install
npm run dev      # http://localhost:5173/emerald-bao-vinh/
npm run build    # build ra dist/ (tsc + vite build)
npm run preview  # xem bản build
```

Backend chạy riêng ở `../server` (cổng 3001). Khi backend chưa chạy,
frontend tự fallback về dữ liệu localStorage (khóa `ebv_accounts`,
`ebv_session`, `ebv_bookings`, `ebv_visits`) như web cũ.

Biến môi trường (xem `.env.example`):

- `VITE_API_URL` — mặc định local `http://localhost:3001`, production
  `https://emerald-bao-vinh-api.onrender.com`.

## Deploy GitHub Pages

- `vite.config.ts`: `base: '/emerald-bao-vinh/'`.
- SPA: `public/404.html` + đoạn script khôi phục đường dẫn trong
  `index.html` (cùng trick với camping-shop).
- Workflow mẫu: `docs/pages.yml` — copy sang repo-root
  `.github/workflows/pages.yml` (đặt `VITE_API_URL` trỏ Render).

## Cấu trúc

```
app/
  index.html, public/404.html, public/images/   # ảnh trích từ web tĩnh v22
  src/
    main.tsx, App.tsx, index.css                # router + design system
    lib/      api.ts (timeout 10s) · localStore.ts · toast.ts · format.ts · i18n.ts
    data/     content.ts                        # nội dung thật: lô, vị trí, FAQ...
    context/  AuthContext.tsx · UiContext.tsx   # auth (API + fallback) · theme/lang
    components/ Header · Footer · ExploreNav · GoogleMap · LoanCalculator ·
                VisitBookingForm · HoldBookingForm · Lightbox · ui (SubmitButton...)
    pages/    Home · Location · Lots · Policy · HouseT1 · RealPhotos · Renders ·
              Legal · Knowledge · Auth · ProfilePage · AdminPage
```

## Quy tắc nội dung (Huy chốt)

- KHÔNG hiển thị giá từng lô ở bất cứ đâu. Lô chỉ hiện mã, diện tích, số
  tầng, hướng, trạng thái + nút liên hệ Em Hà 0935 059 036 để hỏi giá.
- GIỮ booking giữ chỗ 50 triệu + chiết khấu 2%.
- Máy tính vay MB 70%: ô nhập giá căn ĐỂ TRỐNG, khách tự nhập.
- Không giỏ hàng / mua ngay / đánh giá / mã giảm giá.

## Lưu ý kỹ thuật

- API client timeout 10 giây: backend chế độ fallback (chưa có MySQL) lần
  gọi đầu sau khi khởi động có thể mất vài giây do thử nối DB. Mọi thao
  tác đăng nhập / đăng ký / đặt lịch / booking đều có spinner + chữ
  "Đang xử lý..." trong lúc chờ, không treo im lặng.
- Tài khoản seed local (chỉ khi backend chưa chạy): admin — tên đăng nhập
  `admin`, Khách Test — `0900000001` / `test@emeraldbaovinh.vn`, mật khẩu
  demo `123456`. Mật khẩu plaintext của seed trong web cũ không còn tra
  được (chỉ còn hash) nên seed local đặt lại theo quy ước mật khẩu demo
  của backend fallback.
- Ảnh: trích từ web tĩnh v22 ra `public/images/` (20 ảnh duy nhất, gồm
  logo trong suốt, flycam, phối cảnh 3D, mô hình, mặt bằng T1). Ảnh vệ tinh
  Google Maps không đưa vào web — vị trí dùng iframe Google Maps theo tọa
  độ 16.4935683, 107.5731535, có khung tĩnh dự phòng khi bị chặn.
