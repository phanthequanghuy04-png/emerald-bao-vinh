import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ExploreNav from '../components/ExploreNav'
import NewsSection from '../components/NewsSection'
import { AMENITIES } from '../data/content'
import { useUi } from '../context/UiContext'
import { img } from '../lib/assets'

/** 6 câu typewriter của demo — giữ 2100ms → xóa 34ms/ký tự → gõ 64ms/ký tự. */
const TYPEWRITER_PHRASES = [
  'Sổ hồng riêng từng căn',
  'Hạ tầng nghiệm thu 100%',
  'Mặt tiền trục đường 36m',
  'Hơn 45 tiện ích nội khu',
  'Gara ô tô riêng trong nhà',
  'Tường riêng – móng riêng',
]

/** 6 ảnh nền hero mới (phối cảnh khu đô thị ven sông, shophouse 3 tầng,
    hoàng hôn) — tạo mới hoàn toàn, KHÔNG dùng ảnh hero-slide web chính,
    không dùng ảnh sự kiện hay flycam. Thứ tự 01→06. */
const HERO_SLIDES = [
  'hero-new-01.webp',
  'hero-new-02.webp',
  'hero-new-03.webp',
  'hero-new-04.webp',
  'hero-new-05.webp',
  'hero-new-06.webp',
]

/** Tốc độ tự chạy slider hero: 5 giây/slide (chuyển crossfade 350ms — xem CSS). */
const HERO_AUTOPLAY_MS = 5000

/** Ngưỡng vuốt đổi slide trên mobile. */
const HERO_SWIPE_PX = 50

function isReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/** Icon SVG của 3 value-card "Vì sao Emerald Bao Vinh đáng chọn?" (theo demo). */
const VALUE_ICONS: React.ReactNode[] = [
  <>
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z" />
    <circle cx="12" cy="10" r="3" />
  </>,
  <>
    <path d="M19 5 5 19" />
    <circle cx="6.5" cy="6.5" r="2.5" />
    <circle cx="17.5" cy="17.5" r="2.5" />
  </>,
  <>
    <path d="M3 21h18" />
    <path d="M5 21v-8M9.5 21v-8M14.5 21v-8M19 21v-8" />
    <path d="m2 10 10-6 10 6Z" />
  </>,
]

/** Icon SVG của 8 tiện ích nội khu (theo demo, cùng thứ tự AMENITIES). */
const AMENITY_ICONS: React.ReactNode[] = [
  <>
    <path d="M12 22v-7" />
    <path d="M9 15h6" />
    <path d="M12 15a5 5 0 0 0 5-5c0-1-.4-1.9-1-2.6C17.5 6.6 18 5.3 18 4c-1.3 0-2.6.5-3.4 1C14 3.6 13 2 12 2S10 3.6 9.4 5C8.6 4.5 7.3 4 6 4c0 1.3.5 2.6 1 3.4-.6.7-1 1.6-1 2.6a5 5 0 0 0 6 5Z" />
  </>,
  <>
    <path d="M2 18c1.7 0 1.7 1.5 3.4 1.5S7.1 18 8.8 18s1.7 1.5 3.4 1.5 1.7-1.5 3.4-1.5 1.7 1.5 3.4 1.5S20.7 18 22 18" />
    <path d="M2 22c1.7 0 1.7 1.5 3.4 1.5S7.1 22 8.8 22s1.7 1.5 3.4 1.5 1.7-1.5 3.4-1.5 1.7 1.5 3.4 1.5S20.7 22 22 22" transform="translate(0 -8)" />
    <path d="M8 15 15 5" />
    <circle cx="17.5" cy="4.5" r="1.8" />
  </>,
  <>
    <path d="M22 12h-4l-3 8L9 4l-3 8H2" />
  </>,
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 7l3.5 2.5-1.3 4h-4.4L8.5 9.5Z" />
    <path d="M12 2v5M21 9l-5.5.5M19 19l-4.8-2M5 19l4.8-2M3 9l5.5.5" />
  </>,
  <>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" />
  </>,
  <>
    <path d="M6.5 6.5 17.5 17.5" />
    <path d="m21 21-1-1M3 3l1 1M18 22l4-4M2 6l4-4M3 10l7-7M14 21l7-7" />
  </>,
  <>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 9a3 3 0 0 1 0-6 3 3 0 0 1 0 6ZM12 21a3 3 0 0 1 0-6 3 3 0 0 1 0 6ZM21 12a3 3 0 0 1-6 0 3 3 0 0 1 6 0ZM3 12a3 3 0 0 1 6 0 3 3 0 0 1 6 0Z" />
  </>,
  <>
    <path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10Z" />
    <path d="m9 11.5 2 2 4-4.5" />
  </>,
]


export default function HomePage() {
  const { t } = useUi()
  const [tw, setTw] = useState(TYPEWRITER_PHRASES[0])
  const highlightsRef = useRef<HTMLDivElement>(null)

  // Slider hero: slide hiện tại + tạm dừng khi người dùng tương tác với hero.
  const [slide, setSlide] = useState(0)
  const [paused, setPaused] = useState(false)
  const touchXRef = useRef<number | null>(null)
  const reducedMotion = useRef(isReducedMotion())

  const goTo = useCallback((i: number) => {
    setSlide(((i % HERO_SLIDES.length) + HERO_SLIDES.length) % HERO_SLIDES.length)
  }, [])
  const goNext = useCallback(() => setSlide((s) => (s + 1) % HERO_SLIDES.length), [])
  const goPrev = useCallback(
    () => setSlide((s) => (s - 1 + HERO_SLIDES.length) % HERO_SLIDES.length),
    [],
  )

  // Tự chạy ~5s/slide; dừng khi rê chuột / chạm / focus vào hero, khi rời ra
  // chạy tiếp; tắt hẳn khi người dùng bật giảm chuyển động.
  useEffect(() => {
    if (reducedMotion.current || paused) return
    const id = window.setInterval(() => {
      setSlide((s) => (s + 1) % HERO_SLIDES.length)
    }, HERO_AUTOPLAY_MS)
    return () => window.clearInterval(id)
  }, [paused])

  // Preload slide kế tiếp sau khi trang rảnh (slide đầu đã eager).
  useEffect(() => {
    if (reducedMotion.current) return
    const src = img(HERO_SLIDES[(slide + 1) % HERO_SLIDES.length])
    const load = () => {
      const im = new Image()
      im.src = src
    }
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(load)
      return () => w.cancelIdleCallback?.(id)
    }
    const id = window.setTimeout(load, 1200)
    return () => window.clearTimeout(id)
  }, [slide])

  const onHeroTouchStart = (e: React.TouchEvent) => {
    setPaused(true)
    touchXRef.current = e.touches[0]?.clientX ?? null
  }
  const onHeroTouchEnd = (e: React.TouchEvent) => {
    const x0 = touchXRef.current
    touchXRef.current = null
    setPaused(false)
    if (x0 == null) return
    const dx = (e.changedTouches[0]?.clientX ?? x0) - x0
    if (dx <= -HERO_SWIPE_PX) goNext()
    else if (dx >= HERO_SWIPE_PX) goPrev()
  }
  const onHeroKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      goNext()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      goPrev()
    }
  }

  // Typewriter: giữ 2,1s → xóa 34ms/ký tự → gõ 64ms/ký tự (như demo).
  useEffect(() => {
    if (isReducedMotion()) return
    let p = 0
    let c = TYPEWRITER_PHRASES[0].length
    let mode: 'hold' | 'del' | 'type' = 'hold'
    let acc = 0
    let last = performance.now()
    let raf = 0
    const step = (now: number) => {
      const dt = now - last
      last = now
      acc += dt
      if (mode === 'hold') {
        if (acc >= 2100) {
          acc = 0
          mode = 'del'
        }
      } else if (mode === 'del') {
        while (acc >= 34 && c > 0) {
          acc -= 34
          c -= 1
        }
        if (c <= 0) {
          p = (p + 1) % TYPEWRITER_PHRASES.length
          mode = 'type'
          acc = 0
        }
      } else {
        const wlen = TYPEWRITER_PHRASES[p].length
        while (acc >= 64 && c < wlen) {
          acc -= 64
          c += 1
        }
        if (c >= wlen) {
          mode = 'hold'
          acc = 0
        }
      }
      const s = TYPEWRITER_PHRASES[p].slice(0, c)
      setTw((prev) => (prev === s ? prev : s))
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [])

  // Count-up cho số liệu hero: 1.3s, easing 1-(1-k)^3, observer threshold .4.
  useEffect(() => {
    const root = highlightsRef.current
    if (!root || isReducedMotion()) return
    const countUp = (el: HTMLElement) => {
      const txt = el.textContent ?? ''
      const m = txt.match(/([\d]+(?:[.,]\d+)?)/)
      if (!m) return
      const target = parseFloat(m[1].replace(',', '.'))
      const dec = m[1].includes(',') || m[1].includes('.')
      const pre = txt.slice(0, m.index)
      const suf = txt.slice((m.index ?? 0) + m[1].length)
      const dur = 1.3
      let elapsed = 0
      let last = performance.now()
      let raf = 0
      const task = (now: number) => {
        elapsed += (now - last) / 1000
        last = now
        const k = Math.min(1, elapsed / dur)
        const e = 1 - Math.pow(1 - k, 3)
        const v = target * e
        el.textContent = pre + (dec ? v.toFixed(2).replace('.', ',') : String(Math.round(v))) + suf
        if (k >= 1) {
          el.textContent = txt
          return
        }
        raf = requestAnimationFrame(task)
      }
      raf = requestAnimationFrame(task)
      return () => cancelAnimationFrame(raf)
    }
    const els = Array.from(root.querySelectorAll<HTMLElement>('.hl b'))
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => countUp(el))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            countUp(entry.target as HTMLElement)
            io.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.4 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  const overviewCards = [
    { titleKey: 'ovCard1T', descKey: 'ovCard1D' },
    { titleKey: 'ovCard2T', descKey: 'ovCard2D' },
    { titleKey: 'ovCard3T', descKey: 'ovCard3D' },
  ]

  return (
    <main id="main">
      {/* Hero — slider ảnh nền full-bleed (6 ảnh hero-new), toàn bộ nội dung
          chữ/nút phủ trên ảnh; chỉ lấy thông tin chữ từ poster, không dùng
          ảnh poster. */}
      <section
        className="hero"
        role="region"
        aria-roledescription="carousel"
        aria-label={t('heroSliderLabel')}
        tabIndex={0}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={onHeroTouchStart}
        onTouchEnd={onHeroTouchEnd}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false)
        }}
        onKeyDown={onHeroKeyDown}
      >
        {/* Ảnh nền: slide đầu tải ngay, 5 slide sau lazy; chuyển crossfade 350ms. */}
        <div className="hero-slides" aria-hidden="true">
          {HERO_SLIDES.map((f, i) => (
            <img
              key={f}
              className={i === slide ? 'hero-slide on' : 'hero-slide'}
              src={img(f)}
              alt=""
              loading={i === 0 ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={i === 0 ? 'high' : undefined}
              draggable={false}
            />
          ))}
        </div>
        {/* Lớp phủ tối gradient nhiều lớp — chữ trắng đọc rõ trên cả 6 ảnh. */}
        <div className="hero-shade" aria-hidden="true" />
        <div className="wrap">
          <div className="hero-shell">
            <svg className="rot-badge" viewBox="0 0 100 100" aria-hidden="true">
              <defs>
                <path id="rbCirc" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
              </defs>
              <text>
                <textPath href="#rbCirc">Emerald Bao Vinh • Mở bán Giai đoạn 1 • </textPath>
              </text>
              <text className="rb-c" x="50" y="57" textAnchor="middle">
                ✦
              </text>
            </svg>
            <span className="badge">
              <i></i> <span>{t('heroBadge')}</span>
            </span>
            <h1>{t('heroH1')}</h1>
            <div className="sub">{t('heroSub')}</div>
            <p className="hero-desc">{t('heroDesc')}</p>
            <p className="hero-rotate" aria-label="Điểm nổi bật của dự án">
              ✦ <span className="tw">{tw}</span>
            </p>
            <div className="hero-highlights" ref={highlightsRef}>
              {/* Thẻ đầu giữ nền vàng gold như demo (chỉ đổi chữ giá thành
                  "Giá liên hệ Em Hà" theo quyết định không để giá trên web). */}
              <div className="hl hl-gold">
                <span>{t('hlDeed')}</span>
                <b>{t('hlDeedValue')}</b>
              </div>
              <div className="hl">
                <span>{t('hlRaw')}</span>
                <b>{t('hlFloors')}</b>
              </div>
              <div className="hl">
                <span>{t('hlArea')}</span>
                <b>{t('hlAreaValue')}</b>
              </div>
              <div className="hl">
                <span>{t('hlBank')}</span>
                <b>{t('hlBankValue')}</b>
              </div>
            </div>
            <div className="hero-feats">
              <span className="feat">
                <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>{' '}
                <span>
                  {t('featLoc')} <b>{t('featLocB')}</b>
                </span>
              </span>
              <span className="feat">
                <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
                  <path d="M2 20h20" />
                  <path d="M4 20V8l5 3V8l5 3V4h6v16" />
                </svg>{' '}
                <span>
                  {t('featInfra')} <b>{t('featInfraB')}</b>
                </span>
              </span>
              <span className="feat">
                <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
                  <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1Z" />
                </svg>{' '}
                <span>
                  {t('featRes')} <b>{t('featResB')}</b>
                </span>
              </span>
              <span className="feat">
                <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
                  <path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10Z" />
                  <path d="m9 11.5 2 2 4-4.5" />
                </svg>{' '}
                <span>
                  {t('featLeg')} <b>{t('featLegB')}</b>
                </span>
              </span>
            </div>
            <div className="hero-cta">
              <Link to="/kien-thuc-lien-he" className="btn btn-contact btn-glow">
                {t('bookVisit')}
              </Link>
              <Link to="/quy-can" className="btn btn-ghostw">
                {t('ctaLots')}
              </Link>
            </div>
          </div>
        </div>
        {/* Điều khiển slider: mũi tên 2 bên (căn giữa dọc) + chấm chọn slide
            ở góc dưới-phải, trên dải stats tràn lên hero — không che nút CTA. */}
        <button
          type="button"
          className="hero-arrow hero-prev"
          onClick={goPrev}
          aria-label={t('heroSlidePrev')}
        >
          ‹
        </button>
        <button
          type="button"
          className="hero-arrow hero-next"
          onClick={goNext}
          aria-label={t('heroSlideNext')}
        >
          ›
        </button>
        {/* Nhãn cố định: 6 ảnh hero là phối cảnh minh họa do AI tạo mới,
            không phải ảnh thật của dự án — hiện trên mọi slide, góc dưới-trái,
            không che CTA hay chấm chọn slide. */}
        <span className="hero-illus" aria-hidden="false">
          <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <circle cx="9" cy="9" r="2" />
            <path d="m21 15-4.5-4.5L6 21" />
          </svg>
          {t('heroIllustration')}
        </span>
        <div className="hero-dots">
          {HERO_SLIDES.map((f, i) => (
            <button
              key={f}
              type="button"
              className={i === slide ? 'on' : ''}
              onClick={() => goTo(i)}
              aria-label={`${t('heroSlideGoTo')} ${i + 1}`}
              aria-current={i === slide ? true : undefined}
            >
              <i />
            </button>
          ))}
        </div>
      </section>



      {/* Stats sau hero — 4 cột, tràn lên trên hero 44px. */}
      <div className="wrap stats">
        <div className="stats-grid">
          <div className="stat reveal">
            <b>{t('stLocB')}</b>
            <span>{t('stLocS')}</span>
          </div>
          <div className="stat reveal" style={{ '--d': '.08s' } as React.CSSProperties}>
            <b>{t('stInfraB')}</b>
            <span>{t('stInfraS')}</span>
          </div>
          <div className="stat reveal" style={{ '--d': '.16s' } as React.CSSProperties}>
            <b>{t('stResB')}</b>
            <span>{t('stResS')}</span>
          </div>
          <div className="stat reveal" style={{ '--d': '.24s' } as React.CSSProperties}>
            <b>{t('stLegB')}</b>
            <span>{t('stLegS')}</span>
          </div>
        </div>
      </div>

      {/* Mục chọn nội dung ngay sau hero. */}
      <ExploreNav current="/" />

      {/* Teaser dẫn sang landing page VR360 riêng — trang chủ không nhúng tour. */}
      <div className="vr-teaser glass reveal">
        <div className="kicker">{t('vrKicker')}</div>
        <h3>{t('vrTitle')}</h3>
        <p>{t('vrTeaser')}</p>
        <Link to="/vr360" className="btn">
          {t('vrGoTo')}
        </Link>
      </div>

      {/* Tổng quan — demo có đúng 3 thẻ value-card (không có thẻ thứ 4). */}
      <section id="tong-quan">
        <div className="wrap">
          <div className="sec-head reveal">
            <div className="kicker">{t('ovKicker')}</div>
            <h2>{t('ovTitle')}</h2>
          </div>
          <div className="grid3">
            {overviewCards.map((card, i) => (
              <div
                key={card.titleKey}
                className="value-card reveal"
                style={
                  i === 0
                    ? undefined
                    : ({ '--d': `${(i * 0.1).toFixed(1)}s` } as React.CSSProperties)
                }
              >
                <div className="icon">
                  <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
                    {VALUE_ICONS[i]}
                  </svg>
                </div>
                <h3>{t(card.titleKey)}</h3>
                <p className="card-line">{t(card.descKey)}</p>
              </div>
            ))}
          </div>

          <div className="grid2" style={{ marginTop: 44 }}>
            <figure className="reveal-scale">
              <img
                className="prod-img"
                loading="lazy"
                decoding="async"
                width="1920"
                height="1280"
                src={img('interior-living.webp')}
                alt="Phối cảnh nội thất phòng khách liền bếp hiện đại trong căn nhà phố Emerald Bao Vinh"
              />
              <figcaption>Phối cảnh nội thất phòng khách — bếp trong căn điển hình</figcaption>
            </figure>
            <div className="reveal">
              <div className="kicker">{t('prodKicker')}</div>
              <h2 style={{ fontSize: 30, marginTop: 14 }}>
                Nhà phố 3 tầng, công năng đầy đủ cho gia đình
              </h2>
              <ul className="spec-list">
                <li>
                  <span className="check">✓</span>
                  <span>
                    <b>Đất:</b> 133–158 m² (ngang 7–7,5 m)
                  </span>
                </li>
                <li>
                  <span className="check">✓</span>
                  <span>
                    <b>Xây dựng:</b> 256 m² sàn, 3 tầng
                  </span>
                </li>
                <li>
                  <span className="check">✓</span>
                  <span>
                    <b>Công năng:</b> 4 phòng ngủ, 4 WC
                  </span>
                </li>
                <li>
                  <span className="check">✓</span>
                  <span>Phòng khách, bếp, sân thượng, sân phơi</span>
                </li>
                <li>
                  <span className="check">✓</span>
                  <span>Gara ô tô riêng ngay trong nhà</span>
                </li>
                <li>
                  <span className="check">✓</span>
                  <span>
                    Đường quy hoạch trước nhà{' '}
                    <span style={{ whiteSpace: 'nowrap' }}>13,5&nbsp;m</span>
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <figure className="reveal-scale" style={{ marginTop: 44 }}>
            <img
              className="prod-img"
              loading="lazy"
              decoding="async"
              width="2048"
              height="1320"
              src={img('render-riverside.webp')}
              alt="Phối cảnh toàn khu ven sông — shophouse, công viên, sân bóng & mặt nước"
            />
            <figcaption>
              Phối cảnh toàn khu ven sông — shophouse, công viên, sân bóng &amp; mặt nước
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Tiện ích nội khu. */}
      <section id="tien-ich" className="alt">
        <div className="wrap">
          <div className="sec-head reveal">
            <div className="kicker">{t('amenKicker')}</div>
            <h2>{t('amenTitle')}</h2>
          </div>
          <div className="amen">
            {AMENITIES.map((a, i) => (
              <div
                key={a}
                className="reveal"
                style={
                  i % 4 === 0
                    ? undefined
                    : ({ '--d': `${((i % 4) * 0.05).toFixed(2)}s` } as React.CSSProperties)
                }
              >
                <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
                  {AMENITY_ICONS[i]}
                </svg>
                <span>{a}</span>
              </div>
            ))}
          </div>
          <details className="more reveal">
            <summary>Xem thêm: nhận danh mục 45+ tiện ích</summary>
            <p>
              Gọi{' '}
              <a href="tel:0935059036" style={{ fontWeight: 800, color: 'var(--green-dark)' }}>
                0935 059 036
              </a>{' '}
              (Em Hà) để nhận bảng kê tiện ích đầy đủ và mặt bằng tổng thể.
            </p>
          </details>
        </div>
      </section>

      <NewsSection limit={4} />
    </main>
  )
}
