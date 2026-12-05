import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useUi } from '../context/UiContext'
import { img } from '../lib/assets'

/** Menu desktop đúng demo v22 (ảnh demo + file demo là chuẩn cao nhất):
    chỉ 4 mục — Tổng quan, Vị trí, Bảng giá, Căn T1. "Tổng quan" về trang
    chủ (end: true để chỉ active đúng ở trang chủ, không active ở trang con).
    (Menu 8 mục cũ đã bỏ theo đính chính 2026-12-03.) */
const NAV_DESKTOP = [
  { to: '/', labelKey: 'navOverview', end: true },
  { to: '/vi-tri', labelKey: 'location', end: false },
  { to: '/quy-can', labelKey: 'navPricing', end: false },
  { to: '/nha-mau-t1', labelKey: 'navT1', end: false },
] as const

/** Menu burger mobile — đủ 8 mục như demo (thêm Chính sách & Vay, Pháp lý,
    Ảnh thực tế, Phối cảnh 3D; demo không có "Kiến thức & Liên hệ"). */
const NAV_MOBILE = [
  ...NAV_DESKTOP,
  { to: '/chinh-sach', labelKey: 'navPolicy', end: false },
  { to: '/phap-ly-tien-do', labelKey: 'navLegal', end: false },
  { to: '/hinh-anh-thuc-te', labelKey: 'navPhotos', end: false },
  { to: '/phoi-canh-3d', labelKey: 'renders3d', end: false },
] as const

/** Ticker ưu đãi đúng demo v22 (4 mục, lặp 2 lần khi render). */
const TICKER_ITEMS = [
  'BOOKING 50 TRIỆU — CK 2%',
  'GIÁ CHƯA TỚI 4 TỶ/CĂN',
  'MB VAY TỚI 70%',
  'SỔ HỒNG RIÊNG',
]

/** Header pill kính nổi đúng demo v22: .header-in max-width 1180px, bo 999px,
    logo EMERALD (logo-light.png; dark mode đổi logo-dark.png trắng như demo),
    menu desktop 4 mục; chỉ 1 dòng, dính luôn đầu trang, không tự ẩn khi cuộn. */
export default function Header() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme, lang, setLang, t } = useUi()
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [langOpen, setLangOpen] = useState(false)
  const accountRef = useRef<HTMLDivElement>(null)
  const langRef = useRef<HTMLDivElement>(null)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    setMenuOpen(false)
    setAccountOpen(false)
    setLangOpen(false)
  }, [location.pathname])

  // Bấm ra ngoài thì đóng menu tài khoản / chọn ngôn ngữ.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node
      if (accountRef.current && !accountRef.current.contains(target)) {
        setAccountOpen(false)
      }
      if (langRef.current && !langRef.current.contains(target)) {
        setLangOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const initial = (user?.name ?? '?').trim().charAt(0).toUpperCase()
  const accountMeta = user?.email ?? (user?.role === 'admin' ? 'Admin' : 'Khách hàng')

  return (
    <header className="site-head">
      {/* Ticker ưu đãi GĐ1 lên đầu header. */}
      <div className="ticker-in" role="note" aria-label="Thông báo ưu đãi đang áp dụng">
        <span className="ticker-tag">{t('tickerTag')}</span>
        <div className="ticker-view">
          <div className="ticker-track" aria-hidden="true">
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
              <span key={i}>✦ {item}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="header-in">
        {/* Logo trái — bấm về trang chủ (không có nút Trang chủ riêng). */}
        <Link to="/" className="logo-box" aria-label="Emerald Bao Vinh — về trang chủ">
          {/* Logo Emerald xanh lá (logo-light.png làm từ PDF gốc) — đối chiếu
              base64 header demo: MSE 128 so với logo-light, 11035 so với logo
              REAL. Dark mode đổi sang logo-dark.png trắng, đúng cách demo đổi
              logo bằng content:url khi dark. */}
          <img
            src={img(theme === 'dark' ? 'logo-dark.webp' : 'logo-light.webp')}
            alt="Logo Emerald Bao Vinh"
            onError={(e) => {
              // Logo lỗi (404): ẩn ảnh vỡ, header vẫn còn menu/nút.
              e.currentTarget.style.display = 'none'
            }}
          />
        </Link>

        {/* Menu giữa (desktop). */}
        <nav className="main" aria-label="Điều hướng chính">
          {NAV_DESKTOP.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => (isActive ? 'active' : undefined)}
            >
              {t(item.labelKey)}
            </NavLink>
          ))}
        </nav>

        {/* Cụm phải: Đăng ký/Đăng nhập → chọn ngôn ngữ → sáng/tối → burger. */}
        {user ? (
          <div className="acct-wrap" ref={accountRef}>
            <button
              type="button"
              className="avatar-btn"
              aria-haspopup="menu"
              aria-expanded={accountOpen}
              aria-label={`Tài khoản: ${user.name}`}
              title={user.name}
              onClick={() => setAccountOpen((v) => !v)}
            >
              {/* Chỉ avatar tròn — KHÔNG hiện chữ tên: tên dài như "Quản trị viên"
                  từng bị cắt thành "Quản trị v..."; tên đầy đủ vẫn hiện trong
                  menu tài khoản mở ra bên dưới. */}
              <span className="avatar-circle" aria-hidden="true">
                {initial}
              </span>
            </button>
            {accountOpen ? (
              <div className="acct-menu glass" role="menu" aria-label="Menu tài khoản">
                <div className="acct-menu-head">
                  <span className="avatar-dot" aria-hidden="true">
                    {initial}
                  </span>
                  <div>
                    <b>{user.name}</b>
                    <span>{accountMeta}</span>
                  </div>
                </div>
                <Link to="/profile/thong-tin" className="acct-item" role="menuitem">
                  <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
                  </svg>
                  {t('myInfo')}
                </Link>
                <Link to="/profile/lich-xem-dat" className="acct-item" role="menuitem">
                  <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
                    <rect x="3" y="5" width="18" height="16" rx="3" />
                    <path d="M3 10h18M8 3v4M16 3v4" />
                  </svg>
                  {t('myVisits')}
                </Link>
                <Link to="/profile/doi-mat-khau" className="acct-item" role="menuitem">
                  <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
                    <circle cx="8" cy="16" r="4" />
                    <path d="m11 13 9-9M17 4l3 3M14 7l3 3" />
                  </svg>
                  {t('changePassword')}
                </Link>
                {user.role === 'admin' ? (
                  <Link to="/profile/admin" className="acct-item" role="menuitem">
                    <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
                      <path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10Z" />
                      <path d="m9 11.5 2 2 4-4.5" />
                    </svg>
                    {t('adminArea')}
                  </Link>
                ) : null}
                <div className="acct-sep" aria-hidden="true"></div>
                <button
                  type="button"
                  className="acct-item danger"
                  role="menuitem"
                  onClick={handleLogout}
                >
                  <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <path d="m16 17 5-5-5-5M21 12H9" />
                  </svg>
                  {t('logout')}
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="acct-wrap">
            <Link to="/dang-nhap" className="btn auth-btn">
              {t('loginRegister')}
            </Link>
          </div>
        )}

        <div className="lang-wrap" ref={langRef}>
          <button
            type="button"
            className="lang-btn"
            aria-haspopup="listbox"
            aria-expanded={langOpen}
            aria-label="Chọn ngôn ngữ / Language"
            onClick={() => setLangOpen((v) => !v)}
          >
            <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20M12 2a15.3 15.3 0 0 1 0 20 15.3 15.3 0 0 1 0-20Z" />
            </svg>
            <span>{lang === 'vi' ? 'VI' : 'EN'}</span>
            <span className="chev" aria-hidden="true">
              ▾
            </span>
          </button>
          {langOpen ? (
            <div className="lang-menu glass" role="listbox" aria-label="Chọn ngôn ngữ">
              <button
                type="button"
                role="option"
                aria-selected={lang === 'vi'}
                onClick={() => {
                  setLang('vi')
                  setLangOpen(false)
                }}
              >
                Tiếng Việt
                {lang === 'vi' ? (
                  <span className="chk" aria-hidden="true">
                    ✓
                  </span>
                ) : null}
              </button>
              <button
                type="button"
                role="option"
                aria-selected={lang === 'en'}
                onClick={() => {
                  setLang('en')
                  setLangOpen(false)
                }}
              >
                English
                {lang === 'en' ? (
                  <span className="chk" aria-hidden="true">
                    ✓
                  </span>
                ) : null}
              </button>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          className="theme-btn"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? t('lightMode') : t('darkMode')}
          title={theme === 'dark' ? t('lightMode') : t('darkMode')}
        >
          <svg className="ic ic-moon" aria-hidden="true" viewBox="0 0 24 24">
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
          </svg>
          <svg className="ic ic-sun" aria-hidden="true" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
        </button>

        <button
          type="button"
          className="menu-btn"
          aria-label="Mở menu điều hướng"
          aria-expanded={menuOpen}
          aria-controls="mobileNav"
          onClick={() => setMenuOpen((v) => !v)}
        >
          ☰
        </button>
      </div>

      {/* Menu mobile bung xuống dưới header (vẫn 1 dòng header). */}
      {menuOpen ? (
        <nav className="mobile-nav" id="mobileNav" aria-label="Menu di động">
          {NAV_MOBILE.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => (isActive ? 'active' : undefined)}
            >
              {t(item.labelKey)}
            </NavLink>
          ))}
          {/* Không còn nút Đăng ký/Đăng nhập ở cuối menu burger (đã bỏ
              2026-12-03 theo yêu cầu: nút này chỉ ở trên thanh header,
              tránh trùng lặp trên mobile). */}
        </nav>
      ) : null}
    </header>
  )
}
