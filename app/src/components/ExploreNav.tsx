import { Link } from 'react-router-dom'
import { EXPLORE_CARDS } from '../data/content'
import { useUi } from '../context/UiContext'
import { img } from '../lib/assets'

/** Tiêu đề thẻ theo dict i18n của demo (thẻ 3 = "Chính sách bán hàng", thẻ 2 giữ "Quỹ căn"). */
const TITLE_KEYS: Record<string, string> = {
  '/vi-tri': 'expLoc',
  '/quy-can': 'expLots',
  '/chinh-sach': 'expPolicy',
  '/nha-mau-t1': 'expT1',
  '/hinh-anh-thuc-te': 'expPhotos',
  '/phoi-canh-3d': 'exp3d',
  '/phap-ly-tien-do': 'expLegal',
  '/kien-thuc-lien-he': 'expContact',
}

/** Mô tả EN — demo không có bản EN nên dịch từ descVi (ghi rõ trong báo cáo). */
const DESC_EN_KEYS: Record<string, string> = {
  '/vi-tri': 'expDescLoc',
  '/quy-can': 'expDescLots',
  '/chinh-sach': 'expDescPolicy',
  '/nha-mau-t1': 'expDescT1',
  '/hinh-anh-thuc-te': 'expDescPhotos',
  '/phoi-canh-3d': 'expDesc3d',
  '/phap-ly-tien-do': 'expDescLegal',
  '/kien-thuc-lien-he': 'expDescContact',
}

function isFinePointer(): boolean {
  try {
    return window.matchMedia('(pointer:fine)').matches
  } catch {
    return false
  }
}

/**
 * "Chọn nội dung cần xem" — 8 thẻ có ảnh thu nhỏ, hiệu ứng nổi 3D khi
 * hover (nghiêng nhẹ theo chuột) và khi chạm trên mobile (.lift).
 * Giữ đủ 8 thẻ mọi trang; thẻ đang xem thêm class .active (badge "Đang xem"
 * do CSS ::after vẽ, không cần markup riêng).
 */
export default function ExploreNav({ current }: { current?: string }) {
  const { lang, t } = useUi()
  return (
    <section className="explore-sec" aria-label={t('exploreTitle')}>
      <div className="wrap">
        <div className="sec-head">
          <div className="kicker">{t('exploreSub')}</div>
          <h2>{t('exploreTitle')}</h2>
        </div>
        <div className="explore-grid">
          {EXPLORE_CARDS.map((card, i) => {
            const isCurrent = card.to === current
            return (
              <Link
                key={card.to}
                to={card.to}
                className={`explore-card glass${isCurrent ? ' active' : ''}`}
                style={{ '--d': `${(i % 4) * 0.05}s` } as React.CSSProperties}
                aria-current={isCurrent ? 'page' : undefined}
                onPointerMove={(e) => {
                  if (!isFinePointer()) return
                  const el = e.currentTarget
                  const r = el.getBoundingClientRect()
                  const px = (e.clientX - r.left) / r.width - 0.5
                  const py = (e.clientY - r.top) / r.height - 0.5
                  el.style.setProperty('--ry', `${(px * 10).toFixed(2)}deg`)
                  el.style.setProperty('--rx', `${(-py * 10).toFixed(2)}deg`)
                  el.style.setProperty('--ty', '-8px')
                }}
                onPointerDown={(e) => {
                  e.currentTarget.classList.add('lift')
                }}
                onPointerUp={(e) => {
                  const el = e.currentTarget
                  el.classList.remove('lift')
                  el.style.setProperty('--rx', '0deg')
                  el.style.setProperty('--ry', '0deg')
                  el.style.setProperty('--ty', '0px')
                }}
                onPointerCancel={(e) => {
                  const el = e.currentTarget
                  el.classList.remove('lift')
                  el.style.setProperty('--rx', '0deg')
                  el.style.setProperty('--ry', '0deg')
                  el.style.setProperty('--ty', '0px')
                }}
                onPointerLeave={(e) => {
                  const el = e.currentTarget
                  el.classList.remove('lift')
                  el.style.setProperty('--rx', '0deg')
                  el.style.setProperty('--ry', '0deg')
                  el.style.setProperty('--ty', '0px')
                }}
              >
                <span className="exc-media" aria-hidden="true">
                  <img
                    src={img(card.image)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      // Ảnh thu nhỏ lỗi (404/mạng): ẩn ảnh vỡ, khung
                      // .exc-media giữ nền tint + tỉ lệ để thẻ không trống.
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                </span>
                <b>{t(TITLE_KEYS[card.to] ?? 'expLoc')}</b>
                <span>{lang === 'vi' ? card.descVi : t(DESC_EN_KEYS[card.to] ?? 'expDescLoc')}</span>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
