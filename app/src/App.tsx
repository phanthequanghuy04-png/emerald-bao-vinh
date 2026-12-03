import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import HomePage from './pages/HomePage'
import LocationPage from './pages/LocationPage'
import LotsPage from './pages/LotsPage'
import PolicyPage from './pages/PolicyPage'
import HouseT1Page from './pages/HouseT1Page'
import RealPhotosPage from './pages/RealPhotosPage'
import RendersPage from './pages/RendersPage'
import LegalPage from './pages/LegalPage'
import KnowledgePage from './pages/KnowledgePage'
import AuthPage from './pages/AuthPage'
import AdminPage from './pages/AdminPage'
import {
  ChangePasswordPage,
  MyVisitsPage,
  ProfileInfoPage,
  ProfileLayout,
} from './pages/ProfilePage'
import { SITE } from './data/content'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

/** Toast nổi phía trên trang, tự tắt sau ~5 giây. */
function ToastHost() {
  const [toast, setToast] = useState('')
  useEffect(() => {
    let timer: number | undefined
    const onToast = (e: Event) => {
      const msg = (e as CustomEvent<string>).detail
      setToast(msg)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setToast(''), 5000)
    }
    window.addEventListener('ebv-toast', onToast)
    return () => {
      window.removeEventListener('ebv-toast', onToast)
      window.clearTimeout(timer)
    }
  }, [])
  if (!toast) return null
  return (
    <div className="toast" role="status" aria-live="polite">
      {toast}
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ScrollToTop />
      <a className="skip-link" href="#main">
        Bỏ qua tới nội dung chính
      </a>
      <Header />
      <ToastHost />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/vi-tri" element={<LocationPage />} />
        <Route path="/quy-can" element={<LotsPage />} />
        <Route path="/chinh-sach" element={<PolicyPage />} />
        <Route path="/nha-mau-t1" element={<HouseT1Page />} />
        <Route path="/hinh-anh-thuc-te" element={<RealPhotosPage />} />
        <Route path="/phoi-canh-3d" element={<RendersPage />} />
        <Route path="/phap-ly-tien-do" element={<LegalPage />} />
        <Route path="/kien-thuc-lien-he" element={<KnowledgePage />} />
        <Route path="/dang-nhap" element={<AuthPage />} />
        <Route path="/profile" element={<ProfileLayout />}>
          <Route index element={<ProfileInfoPage />} />
          <Route path="thong-tin" element={<ProfileInfoPage />} />
          <Route path="lich-xem-dat" element={<MyVisitsPage />} />
          <Route path="doi-mat-khau" element={<ChangePasswordPage />} />
          <Route path="admin" element={<AdminPage />} />
        </Route>
        <Route path="/admin" element={<AdminPage />} />
        <Route
          path="*"
          element={
            <main id="main" className="page">
              <div className="glass">
                <h1>Không tìm thấy trang</h1>
                <p>Đường dẫn bạn mở không còn tồn tại.</p>
                <Link to="/" className="btn-primary">
                  ← Về trang chủ
                </Link>
              </div>
            </main>
          }
        />
      </Routes>
      <Footer />
      {/* Nút nổi: gọi Em Hà + về đầu trang. */}
      <div className="fab-wrap">
        <a className="fab fab-call" href={SITE.hotlineTel} aria-label={`Gọi ${SITE.contactName} ${SITE.hotline}`}>
          ☎ {SITE.hotline}
        </a>
        <button
          type="button"
          className="fab fab-top"
          aria-label="Về đầu trang"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          ↑
        </button>
      </div>
    </BrowserRouter>
  )
}
