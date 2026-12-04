# Emerald Bao Vinh — Real Estate Website + Backend API

A real estate website and backend API for Emerald Bao Vinh, Hoa Chau, Hue City — townhouses (3 floors, 256.07 m² floor area, 4 bedrooms / 4 bathrooms, land 133–158 m²), booking with a 50M VND deposit for a 2% discount, and MB Bank loan support up to 70%.

**Live Demo:** https://phanthequanghuy04-png.github.io/emerald-bao-vinh/

**React · TypeScript · Tailwind CSS · Vite · Node.js · Express · MySQL**

## About the Project

Emerald Bao Vinh is a townhouse project in Hoa Chau, Hue City. The houses are T1 shell townhouses: 3 floors, 256.07 m² of floor area, 4 bedrooms / 4 bathrooms, on land of 133–158 m².

- Booking: a 50M VND deposit reserves a lot and gives a 2% discount.
- Financing: MB Bank supports loans up to 70%.
- Contact the sales office for pricing. There is no price list on the website.

## Features

- Home page and landing pages
- Login / register, Profile page, and Admin page
- Lot search (accent-insensitive) and lot filtering
- Booking to view land (site visits and bookings)
- Loan calculator (MB Bank, up to 70%)
- Backend API with auth (bcrypt + JWT), bookings and payments
- Responsive design for mobile, tablet, and desktop
- Accounts and bookings sync across devices when the backend runs with MySQL

This is a real estate website, not a shop: there is no cart, no buy-now checkout, no product reviews, and no discount codes.

## Tech Stack

| Component | Technology |
| --- | --- |
| Frontend | Vite + React + TypeScript + Tailwind CSS v4 |
| Backend | Node.js + Express (port 3001) |
| Database | MySQL (TiDB Cloud, MySQL-compatible) — database `emerald`: `users`, `lots`, `site_visits`, `bookings`, `payments` |
| Auth | bcrypt + JWT (`requireAuth` / `requireAdmin` middleware) |
| Deployment | GitHub Pages (frontend), Render (backend — currently down, 2026-12-05; live demo uses the localStorage fallback), TiDB Cloud (database) — all free tiers |

## Screenshots

Add screenshots here.

## Project Structure

```text
emerald-bao-vinh/
├── README.md          # This file
├── DEPLOY.md          # Step-by-step deployment guide (TiDB Cloud, Render, GitHub Pages)
├── emerald.sql        # MySQL schema (DB `emerald`) + sample data
├── app/               # Frontend (Vite + React + TypeScript + Tailwind v4)
│   ├── vite.config.ts # base: '/emerald-bao-vinh/' for GitHub Pages
│   ├── vercel.json    # Backup Vercel deployment
│   └── src/           # Home, landing pages, login / register, Profile, Admin, lot search, booking, loan calculator
└── server/            # Backend API (Node.js + Express, port 3001)
    ├── server.js      # Starts the HTTP server + creates the admin from environment variables
    ├── api/index.js   # Serverless entry for Vercel
    ├── src/app.js     # API routes
    ├── src/db.js      # MySQL pool + fallback mode
    ├── src/store.js   # In-memory store (fallback mode)
    ├── src/seed.js    # Sample data copied from emerald.sql
    ├── src/auth.js    # bcrypt + JWT + auth middleware
    ├── src/utils.js   # Accent-insensitive search, lot filtering
    ├── .env.example   # Configuration template
    ├── render.yaml    # Deploy the backend to Render (free tier, Blueprint)
    └── vercel.json    # Backup Vercel deployment: /api/* → /api/index
```

## Getting Started

### Prerequisites

- Node.js (and npm)
- MySQL (optional for local use — the backend has a fallback mode that works without MySQL)

### 1. Clone the repository

```bash
git clone https://github.com/phanthequanghuy04-png/emerald-bao-vinh.git
cd emerald-bao-vinh
```

### 2. Run the frontend

```bash
cd app
npm install
npm run dev      # http://localhost:5173
npm run build    # Production build: tsc + vite build → dist/
npm run preview  # Preview the production build in dist/
```

### 3. Run the backend

```bash
cd server
npm install
npm start              # http://localhost:3001
curl http://localhost:3001/api/health
```

By default, the website tries the deployed backend first; when it is not available, it falls back to localStorage. To point the website at the local backend, open DevTools on the website and run:

```js
localStorage.setItem('ebv_api_url', 'http://localhost:3001')
```

### Deployment

See `DEPLOY.md` for the step-by-step guide: frontend on GitHub Pages, backend on Render (free tier), database on TiDB Cloud (free tier). A Vercel deployment is kept as a backup. Note (2026-12-05): the Render backend is currently down (`api/health` returns 404, no server) — the live demo runs on the localStorage fallback until the backend is redeployed.

## Status / Notes

- Demo project — the live demo (local fallback, no backend) uses password 123456 for testing only. Accounts seeded from `emerald.sql` use a placeholder hash and cannot log in until a real bcrypt hash is set (see `emerald.sql` header / `src/auth.js`).

## Vietnamese Summary / Tóm tắt tiếng Việt

Website bất động sản Emerald Bao Vinh (Hóa Châu, TP Huế): nhà liền kề T1, 3 tầng, 256,07m² sàn, 4 phòng ngủ / 4 phòng vệ sinh, đất 133–158m²; giữ chỗ 50 triệu đồng được chiết khấu 2%, ngân hàng MB hỗ trợ vay 70%, liên hệ phòng kinh doanh để hỏi giá. Website có trang chủ, trang landing, đăng nhập / đăng ký, hồ sơ, trang quản trị, tìm lô đất, đặt lịch xem đất và máy tính vay MB 70%. Frontend dùng Vite + React + TypeScript + Tailwind CSS v4, backend Node.js + Express (cổng 3001), cơ sở dữ liệu MySQL (TiDB Cloud), triển khai miễn phí trên GitHub Pages / Render / TiDB Cloud. Lưu ý (05/12/2026): backend Render hiện đã dừng (api/health trả về 404, không có server) — demo trực tiếp đang chạy bằng localStorage fallback cho đến khi backend được triển khai lại. Đây là dự án demo.

## Author

Quang Huy Phan — https://github.com/phanthequanghuy04-png
