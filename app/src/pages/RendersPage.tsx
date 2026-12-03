import { useMemo, useState, type CSSProperties } from 'react'
import Lightbox from '../components/Lightbox'
import PageTop from '../components/PageTop'
import { GALLERY_3D } from '../data/content'
import { img } from '../lib/assets'

type Filter = 'all' | 'model' | 'render'

export default function RendersPage() {
  const [filter, setFilter] = useState<Filter>('all')
  const [lightbox, setLightbox] = useState<number | null>(null)
  const [broken, setBroken] = useState<ReadonlySet<string>>(new Set())

  const items = useMemo(
    () => (filter === 'all' ? GALLERY_3D : GALLERY_3D.filter((g) => g.kind === filter)),
    [filter],
  )

  return (
    <main id="main" className="page">
      <PageTop
        kicker="Phối cảnh 3D · Hình minh họa"
        title="Khu phố khi hoàn thiện"
        sub="Mô hình & phối cảnh — không phải ảnh thực tế. Bấm ảnh để phóng to."
        current="/phoi-canh-3d"
      />
      <section className="section">
        <div className="seg reveal" role="group" aria-label="Lọc thư viện hình ảnh">
          {(
            [
              ['all', `Tất cả (${GALLERY_3D.length})`],
              ['model', `Mô hình sa bàn (${GALLERY_3D.filter((g) => g.kind === 'model').length})`],
              ['render', `Phối cảnh 3D (${GALLERY_3D.filter((g) => g.kind === 'render').length})`],
            ] as [Filter, string][]
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              className={`gal-filter${filter === v ? ' active' : ''}`}
              aria-pressed={filter === v}
              onClick={() => setFilter(v)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="gal-grid">
          {items.map((g) => {
            const idx = GALLERY_3D.indexOf(g)
            return (
              <div
                key={g.src}
                className="gal-card glass reveal-scale"
                style={idx % 2 === 1 ? ({ '--d': '.08s' } as CSSProperties) : undefined}
              >
                <figure>
                  {broken.has(g.src) ? (
                    <div className="img-fallback" role="status">
                      <b>{g.title}</b>
                      <span>Ảnh chưa tải được — bấm để xem lại hoặc tải lại trang.</span>
                    </div>
                  ) : (
                    <img
                      loading="lazy"
                      decoding="async"
                      className="gal-img"
                      src={img(g.src)}
                      alt={g.alt}
                      data-zoom
                      tabIndex={0}
                      role="button"
                      aria-label={`Phóng to hình minh họa ${g.title}`}
                      onClick={() => setLightbox(idx)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') setLightbox(idx)
                      }}
                      onError={() =>
                        setBroken((prev) => new Set(prev).add(g.src))
                      }
                    />
                  )}
                  <figcaption>
                    <span className="illus-badge">
                      Hình minh họa · {g.kind === 'model' ? 'Mô hình' : 'Phối cảnh 3D'}
                    </span>
                  </figcaption>
                </figure>
                <h3>{g.title}</h3>
                <p className="card-line">{g.desc}</p>
              </div>
            )
          })}
        </div>
      </section>
      {lightbox !== null ? (
        <Lightbox
          images={GALLERY_3D.map((g) => ({ src: g.src, title: g.title, alt: g.alt }))}
          start={lightbox}
          onClose={() => setLightbox(null)}
        />
      ) : null}
    </main>
  )
}
