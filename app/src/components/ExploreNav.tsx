import { Link } from 'react-router-dom'
import { EXPLORE_CARDS } from '../data/content'
import { useUi } from '../context/UiContext'
import { img } from '../lib/assets'

/**
 * "Chọn nội dung cần xem" — 8 thẻ có ảnh thu nhỏ, hiệu ứng nổi 3D khi
 * hover (nghiêng nhẹ theo chuột) và khi chạm trên mobile (active).
 */
export default function ExploreNav({ current }: { current?: string }) {
  const { lang, t } = useUi()
  return (
    <section className="explore" aria-label={t('exploreTitle')}>
      <p className="section-kicker">{t('exploreSub')}</p>
      <h2 className="section-title">{t('exploreTitle')}</h2>
      <div className="explore-grid">
        {EXPLORE_CARDS.filter((c) => c.to !== current).map((card, i) => (
          <Link
            key={card.to}
            to={card.to}
            className="explore-card glass"
            style={{ '--d': `${i * 0.05}s` } as React.CSSProperties}
            onMouseMove={(e) => {
              const el = e.currentTarget
              const r = el.getBoundingClientRect()
              const rx = ((e.clientY - r.top) / r.height - 0.5) * -8
              const ry = ((e.clientX - r.left) / r.width - 0.5) * 8
              el.style.setProperty('--rx', `${rx}deg`)
              el.style.setProperty('--ry', `${ry}deg`)
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.setProperty('--rx', '0deg')
              e.currentTarget.style.setProperty('--ry', '0deg')
            }}
          >
            <span className="exc-media" aria-hidden="true">
              <img src={img(card.image)} alt="" loading="lazy" decoding="async" />
            </span>
            <span className="exc-title">
              {lang === 'vi' ? card.titleVi : card.titleEn}
            </span>
            <span className="exc-desc">{card.descVi}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
