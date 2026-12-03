import { useCallback, useEffect, useRef, useState } from 'react'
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
import NewsPage from './pages/NewsPage'
import Vr360Page from './pages/Vr360Page'
import AuthPage from './pages/AuthPage'
import AdminPage from './pages/AdminPage'
import {
  AdminIntroCard,
  ChangePasswordPage,
  MyVisitsPage,
  ProfileInfoPage,
  ProfileLayout,
} from './pages/ProfilePage'
import { useAuth } from './context/AuthContext'
import { getAdminSiteVisitsApi, getAdminUsersApi } from './lib/api'
import type { SiteVisit, User } from './lib/api'
import { getLocalAccounts, getLocalVisits } from './lib/localStore'
import type { ToastAction, ToastDetail } from './lib/toast'
import { SITE } from './data/content'

/** Tôn trọng "giảm chuyển động" của hệ thống (demo: bỏ count-up/typewriter, cuộn auto). */
function prefersReduced(): boolean {
  try {
    return Boolean(
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    )
  } catch {
    return false
  }
}

/** Cuộn lên đầu mỗi khi đổi route; hiệu ứng vào trang pageIn .45s chạy bằng CSS trên <main>. */
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: prefersReduced() ? 'auto' : 'smooth' })
  }, [pathname])
  return null
}

/**
 * Reveal khi cuộn + tạm dừng animation ngoài màn hình (demo v22):
 * - IntersectionObserver threshold .12, rootMargin '0px 0px -30px 0px' gắn
 *   .in cho .reveal/.reveal-scale; quét bù (sweep) lúc 60/500/1300ms.
 * - Observer rootMargin 80px gắn .anim-off cho hiệu ứng lặp ngoài khung hình.
 * Chạy lại mỗi lần đổi route vì trang mới mount nội dung mới.
 *
 * CỨNG HÓA 2026-12-03 (phần C — quét vùng trống): bản cũ chỉ quét danh sách
 * .reveal lúc đổi route + MutationObserver chỉ bắt node mới thêm vào rồi
 * phó mặc cho IntersectionObserver. Nếu IO không bắn cho một phần tử muộn
 * (VD: thẻ lô + bảng so sánh ở Quỹ căn render sau khi API về; section bị
 * content-visibility bỏ qua; đổi route đúng lúc dữ liệu đang tải), phần tử
 * đó ở mãi opacity:0 — trang hiện vùng nền gradient trống lớn. Nay:
 * - sweepAll() quét TOÀN BỘ `.reveal:not(.in)` trong document (không chỉ
 *   danh sách lúc đầu), gắn .in ngay cho phần tử đã trong/gần khung hình;
 * - sweepAll() chạy định kỳ 1,5s + khi cuộn/resize + khi node mới thêm vào,
 *   nên mọi cơ chế render muộn (thêm node, đổi class, đổi điều kiện hiển
 *   thị) đều được bắt; phần tử dưới khung hình vẫn giữ nguyên animation
 *   khi cuộn tới (chỉ gắn .in khi đã trong/gần khung hình, biên +240px).
 */
function PageEffects() {
  const { pathname } = useLocation()
  useEffect(() => {
    const reduced = prefersReduced()
    const inView = (el: Element): boolean => {
      const r = el.getBoundingClientRect()
      if (!r.width && !r.height) return false
      return r.bottom > -240 && r.top < window.innerHeight + 240
    }
    const revealEls = Array.from(
      document.querySelectorAll('.reveal, .reveal-scale'),
    )
    let io: IntersectionObserver | null = null
    if ('IntersectionObserver' in window && !reduced) {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add('in')
              io?.unobserve(e.target)
            }
          })
        },
        { threshold: 0.12, rootMargin: '0px 0px -30px 0px' },
      )
      revealEls.forEach((el) => io?.observe(el))
    } else {
      revealEls.forEach((el) => el.classList.add('in'))
    }
    // Quét toàn bộ .reveal chưa .in (kể cả render muộn): phần tử đã trong/
    // gần khung hình thì gắn .in ngay, còn lại gắn vào observer.
    const sweepAll = () => {
      document
        .querySelectorAll('.reveal:not(.in), .reveal-scale:not(.in)')
        .forEach((el) => {
          if (reduced || inView(el)) {
            el.classList.add('in')
            io?.unobserve(el)
          } else if (io) {
            io.observe(el)
          }
        })
    }
    const sweep = () => {
      revealEls.forEach((el) => {
        if (el.classList.contains('in')) return
        const r = el.getBoundingClientRect()
        if (!r.width && !r.height) return
        if (r.bottom > -240 && r.top < window.innerHeight + 240)
          el.classList.add('in')
      })
    }
    const t1 = window.setTimeout(sweep, 60)
    const t2 = window.setTimeout(sweep, 500)
    const t3 = window.setTimeout(sweep, 1300)
    // Lưới an toàn định kỳ + khi cuộn/resize: bắt mọi .reveal mà IO bỏ lỡ.
    const t4 = window.setTimeout(sweepAll, 1500)
    const sweepTimer = window.setInterval(sweepAll, 1500)
    let raf = 0
    let scrollDirty = false
    const onScrollResize = () => {
      if (scrollDirty) return
      scrollDirty = true
      raf = requestAnimationFrame(() => {
        scrollDirty = false
        sweepAll()
      })
    }
    window.addEventListener('scroll', onScrollResize, { passive: true })
    window.addEventListener('resize', onScrollResize)

    let pio: IntersectionObserver | null = null
    if ('IntersectionObserver' in window && !reduced) {
      const animEls = Array.from(
        document.querySelectorAll(
          '.hl,.t1-badge,.loc-pin,.hotline-btn,.float-call a,.ticker-track,.rot-badge,.btn-glow,.badge,.fly-badge,.hero-shell',
        ),
      )
      pio = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            e.target.classList.toggle('anim-off', !e.isIntersecting)
          })
        },
        { rootMargin: '80px 0px' },
      )
      animEls.forEach((el) => pio?.observe(el))
    }
    // Phần tử .reveal render muộn (dữ liệu tải bất đồng bộ, ví dụ thẻ lô ở
    // trang Quỹ căn chỉ hiện sau khi API trả về) không có trong danh sách quét
    // lúc đầu nên không bao giờ được gắn .in và mãi tàng hình. MutationObserver
    // bắt các phần tử mới xuất hiện và gắn chúng vào observer (hoặc gắn .in
    // ngay khi giảm chuyển động).
    const seenReveal = new WeakSet<Element>(revealEls)
    const mo = new MutationObserver((mutations) => {
      mutations.forEach((m) => {
        m.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return
          const els: Element[] = []
          if (node.matches('.reveal, .reveal-scale')) els.push(node)
          node
            .querySelectorAll('.reveal, .reveal-scale')
            .forEach((el) => els.push(el))
          els.forEach((el) => {
            if (seenReveal.has(el)) return
            seenReveal.add(el)
            // Phần tử muộn đã nằm trong khung hình thì hiện ngay, khỏi chờ IO.
            if (reduced || inView(el)) {
              el.classList.add('in')
              return
            }
            if (io) io.observe(el)
            else el.classList.add('in')
          })
        })
      })
      // Đổi class/điều kiện hiển thị không thêm node (VD: lọc, đổi tab) cũng
      // có thể làm .reveal xuất hiện — quét bù sau mỗi đợt mutation.
      sweepAll()
    })
    mo.observe(document.body, { childList: true, subtree: true })
    return () => {
      io?.disconnect()
      pio?.disconnect()
      mo.disconnect()
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
      window.clearTimeout(t4)
      window.clearInterval(sweepTimer)
      window.cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScrollResize)
      window.removeEventListener('resize', onScrollResize)
    }
  }, [pathname])
  return null
}

/**
 * Cuộn trang (demo: 1 listener scroll passive + cập nhật DOM trong rAF):
 * - Thanh tiến trình #scrollProgress (CSS animation-timeline khi hỗ trợ,
 *   JS đặt scaleX dự phòng), vòng ring #ringFg (chu vi 125.6).
 * - Nút #toTop hiện khi scrollY > 600; .float-call .show chỉ khi đã cuộn
 *   qua hết hero (đáy .hero đo bằng getBoundingClientRect; trang không có
 *   hero thì ngưỡng dự phòng 600) — nút nổi không còn đè CTA hero.
 * - Header thêm .scrolled khi scrollY > 24; KHÔNG tự ẩn (giữ nút Profile).
 */
function useScrollEffects() {
  useEffect(() => {
    const prog = document.getElementById('scrollProgress')
    const ring = document.getElementById('ringFg')
    const toTopEl = document.getElementById('toTop')
    const floatCall = document.querySelector('.float-call')
    const headerEl = document.querySelector('header')
    const timelineOK =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('animation-timeline: scroll()')
    let raf = 0
    let dirty = false
    const task = () => {
      dirty = false
      const y = window.scrollY || 0
      const h = document.documentElement.scrollHeight - window.innerHeight
      const p = h > 0 ? Math.min(1, y / h) : 0
      if (prog && !timelineOK) prog.style.transform = `scaleX(${p})`
      if (ring) ring.style.strokeDashoffset = (125.6 * (1 - p)).toFixed(1)
      // Trên /vr360 hai phần tử này không render (FloatingActions trả
      // null) nên toggle dưới đây no-op nhờ ?. — không cần nhánh riêng.
      toTopEl?.classList.toggle('show', y > 600)
      // Nút nổi chỉ hiện khi hero đã cuộn khỏi màn hình: đáy hero đo thật
      // theo từng khổ màn hình (hero cao khác nhau ở mobile/desktop).
      const heroEl = document.querySelector('.hero')
      const heroBottom = heroEl
        ? heroEl.getBoundingClientRect().bottom + y
        : 600
      floatCall?.classList.toggle('show', y > heroBottom)
      headerEl?.classList.toggle('scrolled', y > 24)
      headerEl?.classList.remove('hdr-hide')
    }
    const onScroll = () => {
      if (!dirty) {
        dirty = true
        raf = requestAnimationFrame(task)
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    task()
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])
}

interface ToastItem {
  id: number
  message: string
  action?: ToastAction
}

/** Toast xếp chồng ở cuối màn hình (demo #435/#070): tự tắt 3200ms, 5000ms nếu có action. */
function ToastHost() {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [leaving, setLeaving] = useState<ReadonlySet<number>>(new Set())
  const timers = useRef(new Map<number, number>())
  const nextId = useRef(0)

  const dismiss = useCallback((id: number) => {
    const t = timers.current.get(id)
    if (t !== undefined) {
      window.clearTimeout(t)
      timers.current.delete(id)
    }
    setLeaving((prev) => new Set(prev).add(id))
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id))
      setLeaving((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }, 300)
  }, [])

  useEffect(() => {
    const timersMap = timers.current
    return () => {
      timersMap.forEach((t) => window.clearTimeout(t))
      timersMap.clear()
    }
  }, [])

  useEffect(() => {
    const onToast = (e: Event) => {
      const detail = (e as CustomEvent<ToastDetail | string>).detail
      const message = typeof detail === 'string' ? detail : detail.message
      const action =
        typeof detail === 'string' ? undefined : detail.action
      const id = nextId.current + 1
      nextId.current = id
      setToasts((prev) => [...prev, { id, message, action }])
      timers.current.set(
        id,
        window.setTimeout(() => dismiss(id), action ? 5000 : 3200),
      )
    }
    window.addEventListener('ebv-toast', onToast)
    return () => {
      window.removeEventListener('ebv-toast', onToast)
    }
  }, [dismiss])

  if (toasts.length === 0) return null
  return (
    <div id="toasts" aria-live="polite" aria-label="Thông báo">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast${leaving.has(toast.id) ? ' out' : ''}`}
          role="status"
        >
          <span className="tic">✓</span>
          <span>{toast.message}</span>
          {toast.action ? (
            <button
              type="button"
              onClick={() => {
                toast.action?.onAction()
                dismiss(toast.id)
              }}
            >
              {toast.action.label}
            </button>
          ) : (
            <button
              type="button"
              aria-label="Đóng thông báo"
              onClick={() => dismiss(toast.id)}
            >
              ✕
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

/**
 * Route /profile/admin (spec mục 8): render AdminIntroCard của Agent D trong
 * layout Profile thay vì render thẳng AdminPage. Số liệu lấy qua API admin
 * như AdminPage (API trước, local sau khi backend chưa chạy).
 */
function ProfileAdminRoute() {
  const { user } = useAuth()
  const [accounts, setAccounts] = useState<User[]>([])
  const [visits, setVisits] = useState<SiteVisit[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const [users, siteVisits] = await Promise.all([
          getAdminUsersApi(),
          getAdminSiteVisitsApi(),
        ])
        if (alive) {
          setAccounts(users)
          setVisits(siteVisits)
        }
      } catch {
        if (alive) {
          setAccounts(
            getLocalAccounts().map((a, i) => ({
              id: i + 1,
              name: a.name,
              email: a.email ?? null,
              phone: a.phone,
              role: a.role,
              address: a.address ?? null,
              dob: a.dob ?? null,
              need: a.need ?? null,
              lot: a.lot ?? null,
              locked: a.locked ?? false,
              created_at: a.createdAt,
            })),
          )
          setVisits(getLocalVisits())
        }
      } finally {
        if (alive) setLoaded(true)
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  if (!user || user.role !== 'admin') {
    return (
      <div className="form-card">
        <h3 style={{ fontSize: 19, marginBottom: 8 }}>
          Trang này chỉ dành cho admin
        </h3>
        <p className="card-line">
          Vui lòng đăng nhập bằng tài khoản admin để xem.
        </p>
        <Link to="/dang-nhap" className="btn" style={{ marginTop: 12 }}>
          Tới trang đăng nhập
        </Link>
      </div>
    )
  }
  if (!loaded)
    return (
      <div className="form-card glass" role="status" aria-live="polite">
        <p className="card-line" style={{ margin: 0 }}>
          Đang tải dữ liệu quản trị…
        </p>
      </div>
    )
  return <AdminIntroCard accounts={accounts} visits={visits} />
}

/**
 * Nút nổi gọi/Zalo (.float-call) + nút về đầu trang (#toTop).
 * LỖI 1 (2026-12-03, ảnh 118876 + 118879 18:20): nút nổi có ảnh đại diện
 * (người phụ nữ) + logo Zalo đè lên mép trái panorama/hero và bị cắt nửa
 * ngoài màn hình. ĐÃ XÁC MINH ĐỘC LẬP (18:22): nút này KHÔNG phải của web —
 * không có ảnh chân dung nào trong repo (gallery-portrait.webp là ảnh render
 * mô hình 3D, không phải ảnh người), bundle live không có SDK chat Zalo
 * (sp.zalo.me = 0; chỉ có link zalo.me/0935059036 ở footer/form/.float-call),
 * không có phần tử fixed/absolute nào ở mép trái (.float-call bám góc PHẢI
 * dưới, #toTop cũng ở phải; #chatFab/#chatPanel chỉ là CSS chết không có
 * JSX nào render — đã xóa hẳn các rule này khỏi index.css 2026-12-03);
 * vị trí Y của nút đổi qua 3 ảnh (~35% / ~55% / ~73% viewport) trong khi X
 * luôn dính mép trái — phần tử fixed của web giữ nguyên Y, chỉ bong bóng
 * kéo-thả của hệ thống (Zalo chat bubble trên Android) mới đổi Y và đậu
 * nửa ngoài màn hình như vậy. Nút đó chỉ tắt được trên điện thoại (kéo vào
 * × để đóng / tắt bong bóng chat trong Zalo hoặc Android). Dù vậy, ẩn hẳn
 * nút nổi của web trên /vr360 vẫn là cách an toàn nhất: trang này đã có khối
 * CTA dưới tour ("Đặt lịch xem đất" + "Gọi Em Hà: 0935 059 036") nên không
 * mất kênh liên hệ, và panorama không bao giờ bị nút của web che ở mọi khổ
 * mobile.
 * Component này dùng useLocation nên tự ẩn/hiện lại khi chuyển route SPA
 * (không cần reload); các trang khác giữ nguyên hành vi cũ.
 * KHÔNG đổi class "progress-ring" thành "ring" (xem ghi chú ở #toTop).
 */
function FloatingActions() {
  const { pathname } = useLocation()
  if (pathname === '/vr360' || pathname.startsWith('/vr360/')) return null
  return (
    <>
      {/* Thanh gọi/Zalo nổi (demo .float-call): ẨN tới khi cuộn qua hết hero mới hiện (tránh đè CTA "Xem bảng giá" lúc hero đang hiển thị); floatY 4s, .show khi scrollY > đáy hero. */}
      <div className="float-call">
        <a
          href="https://zalo.me/0935059036"
          target="_blank"
          rel="noopener"
          aria-label="Chat Zalo với Em Hà"
          style={{ background: 'linear-gradient(135deg,#2b8fd6,#0369A1)' }}
        >
          Zalo
        </a>
        <a
          href={SITE.hotlineTel}
          aria-label={`Gọi ${SITE.contactName} ${SITE.hotline}`}
        >
          ☎ <span className="fc-num">{SITE.hotline}</span>
        </a>
      </div>
      {/* Nút về đầu trang + vòng ring tiến trình (demo #450/#343): hiện khi scrollY > 600. */}
      <button
        id="toTop"
        type="button"
        aria-label="Về đầu trang"
        data-tip="Về đầu trang"
        onClick={() =>
          window.scrollTo({
            top: 0,
            behavior: prefersReduced() ? 'auto' : 'smooth',
          })
        }
      >
        <svg className="progress-ring" viewBox="0 0 46 46" aria-hidden="true">
          <circle className="ring-bg" cx="23" cy="23" r="20" />
          <circle
            className="ring-fg"
            id="ringFg"
            cx="23"
            cy="23"
            r="20"
            strokeDasharray="125.6"
            strokeDashoffset="125.6"
          />
        </svg>
        <span className="arr">↑</span>
      </button>
    </>
  )
}

export default function App() {
  useScrollEffects()
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ScrollToTop />
      <PageEffects />
      <div id="scrollProgress" aria-hidden="true" />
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
          <Route path="admin" element={<ProfileAdminRoute />} />
        </Route>
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/tin-tuc" element={<NewsPage />} />
        <Route path="/vr360" element={<Vr360Page />} />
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
      {/* Nút nổi gọi/Zalo + về đầu trang: xem FloatingActions — ẩn hẳn trên
          /vr360 để không che panorama, các trang khác giữ nguyên. */}
      <FloatingActions />
    </BrowserRouter>
  )
}
