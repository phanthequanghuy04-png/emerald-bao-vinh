import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useUi } from '../context/UiContext'
import { img } from '../lib/assets'
import { SITE } from '../data/content'

const NAV = [
  { to: '/', labelKey: 'home', end: true },
  { to: '/vi-tri', labelKey: 'location' },
  { to: '/quy-can', labelKey: 'lots' },
  { to: '/chinh-sach', labelKey: 'policy' },
  { to: '/nha-mau-t1', labelKey: 'houseT1' },
  { to: '/hinh-anh-thuc-te', labelKey: 'realPhotos' },
  { to: '/phoi-canh-3d', labelKey: 'renders3d' },
  { to: '/phap-ly-tien-do', labelKey: 'legal' },
  { to: '/kien-thuc-lien-he', labelKey: 'knowledge' },
] as const

/** Header chỉ 1 dòng, dính luôn đầu trang, không tự ẩn khi cuộn. */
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

  return (
    <header className="site-header">
      <div className="header-in">
        {/* Logo trái — bấm về trang chủ (không có nút Trang chủ riêng). */}
        <Link to="/" className="logo-box" aria-label="Emerald Bao Vinh — về trang chủ">
          <img src={img('logo.png')} alt="Emerald Bao Vinh" className="logo-img" />
        </Link>

        {/* Menu giữa (desktop). */}
        <nav className="main-nav" aria-label="Menu chính">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={'end' in item && item.end}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              {t(item.labelKey)}
            </NavLink>
          ))}
        </nav>

        {/* Cụm phải: tài khoản, sáng/tối, ngôn ngữ, burger (mobile). */}
        <div className="header-actions">
          {user ? (
            <div className="account-wrap" ref={accountRef}>
              <button
                type="button"
                className="avatar-btn"
                aria-haspopup="menu"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((v) => !v)}
              >
                <span className="avatar-circle" aria-hidden="true">
                  {initial}
                </span>
                <span className="avatar-name">{user.name}</span>
              </button>
              {accountOpen ? (
                <div className="account-menu" role="menu">
                  <Link to="/profile/thong-tin" role="menuitem">
                    {t('myInfo')}
                  </Link>
                  <Link to="/profile/lich-xem-dat" role="menuitem">
                    {t('myVisits')}
                  </Link>
                  <Link to="/profile/doi-mat-khau" role="menuitem">
                    {t('changePassword')}
                  </Link>
                  {user.role === 'admin' ? (
                    <Link to="/profile/admin" role="menuitem">
                      {t('adminArea')}
                    </Link>
                  ) : null}
                  <button type="button" role="menuitem" onClick={handleLogout}>
                    {t('logout')}
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <Link to="/dang-nhap" className="btn-auth">
              {t('loginRegister')}
            </Link>
          )}

          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t('lightMode') : t('darkMode')}
            title={theme === 'dark' ? t('lightMode') : t('darkMode')}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>

          <div className="lang-wrap" ref={langRef}>
            <button
              type="button"
              className="icon-btn lang-btn"
              aria-haspopup="listbox"
              aria-expanded={langOpen}
              onClick={() => setLangOpen((v) => !v)}
            >
              {lang === 'vi' ? 'VI' : 'EN'} ▾
            </button>
            {langOpen ? (
              <div className="lang-menu" role="listbox">
                <button
                  type="button"
                  role="option"
                  aria-selected={lang === 'vi'}
                  onClick={() => {
                    setLang('vi')
                    setLangOpen(false)
                  }}
                >
                  Tiếng Việt {lang === 'vi' ? '✓' : ''}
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
                  English {lang === 'en' ? '✓' : ''}
                </button>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            className="icon-btn burger"
            aria-label="Mở menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            ☰
          </button>
        </div>
      </div>

      {/* Menu mobile bung xuống dưới header (vẫn 1 dòng header). */}
      {menuOpen ? (
        <nav className="mobile-nav" aria-label="Menu di động">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={'end' in item && item.end}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              {t(item.labelKey)}
            </NavLink>
          ))}
          <a className="nav-link hotline-link" href={SITE.hotlineTel}>
            ☎ {SITE.hotline} ({SITE.contactName})
          </a>
        </nav>
      ) : null}
    </header>
  )
}
