import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { NEWS_ARTICLES } from '../data/news'
import { useUi } from '../context/UiContext'
import { img } from '../lib/assets'

/**
 * Mục "Tin tức" — thẻ tin tức báo chí về Emerald Bao Vinh.
 * Dữ liệu: `src/data/news.ts` (8 bài, tổng hợp từ mục "KẾT NỐI VỚI EMERALD
 * BAO VINH" trên web chính thức emeraldbaovinh.vn — toàn bài báo bên ngoài,
 * link đích là URL bài gốc trên báo, KHÔNG phải emeraldbaovinh.vn).
 *
 * Dùng 2 nơi:
 * - Trang chủ: <NewsSection limit={4} /> — 4 bài mới nhất + nút xem tất cả.
 * - Trang /tin-tuc: <NewsSection /> — đủ 8 bài.
 * Kiểu thẻ theo đúng design system: glass, bo tròn, reveal khi cuộn
 * (PageEffects quét `.reveal` sẵn có — không cần observer riêng).
 */
export default function NewsSection({ limit }: { limit?: number }) {
  const { t } = useUi()
  const items = limit ? NEWS_ARTICLES.slice(0, limit) : NEWS_ARTICLES
  return (
    <section className="news-sec" aria-label={t('newsTitle')}>
      <div className="wrap">
        <div className="sec-head reveal">
          <div className="kicker">{t('newsKicker')}</div>
          <h2>{t('newsTitle')}</h2>
          <p className="lead">{t('newsSub')}</p>
        </div>
        <div className="news-grid">
          {items.map((a, i) => (
            <article
              key={a.id}
              className="news-card glass reveal"
              style={
                i % 4 === 0
                  ? undefined
                  : ({ '--d': `${((i % 4) * 0.08).toFixed(2)}s` } as CSSProperties)
              }
            >
              <a
                className="news-media"
                href={a.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`${a.title} — ${t('newsReadOn')} ${a.source}`}
              >
                <img
                  src={img(a.thumb)}
                  alt={a.title}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    // Thumbnail lỗi: ẩn ảnh vỡ, khung .news-media giữ nền
                    // tint + tỉ lệ để thẻ không trống (theo mẫu ExploreNav).
                    e.currentTarget.style.display = 'none'
                  }}
                />
                <span className="news-source">{a.source}</span>
              </a>
              <div className="news-body">
                <time className="news-date" dateTime={a.dateISO}>
                  {a.date}
                </time>
                <h3>
                  <a href={a.url} target="_blank" rel="noreferrer">
                    {a.title}
                  </a>
                </h3>
                <p className="card-line">{a.excerpt}</p>
                <a
                  className="news-more"
                  href={a.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t('newsReadOn')} {a.source} ↗
                </a>
              </div>
            </article>
          ))}
        </div>
        {limit && NEWS_ARTICLES.length > limit ? (
          <div className="news-more-wrap reveal">
            <Link to="/tin-tuc" className="btn">
              {t('newsViewAll')}
            </Link>
          </div>
        ) : null}
        <p className="news-note reveal">{t('newsExternalNote')}</p>
      </div>
    </section>
  )
}
