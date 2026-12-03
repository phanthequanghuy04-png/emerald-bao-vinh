import { useMemo, useState } from 'react'
import Lightbox from '../components/Lightbox'
import PageTop from '../components/PageTop'
import { GALLERY_3D } from '../data/content'
import { img } from '../lib/assets'

type Filter = 'all' | 'model' | 'render'

export default function RendersPage() {
  const [filter, setFilter] = useState<Filter>('all')
  const [lightbox, setLightbox] = useState<number | null>(null)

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
        <div className="chip-row" role="group" aria-label="Lọc phối cảnh">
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
              className={`chip${filter === v ? ' on' : ''}`}
              aria-pressed={filter === v}
              onClick={() => setFilter(v)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="card-grid gallery-grid">
          {items.map((g) => {
            const idx = GALLERY_3D.indexOf(g)
            return (
              <figure key={g.src} className="glass media-card">
                <button
                  type="button"
                  className="img-btn"
                  onClick={() => setLightbox(idx)}
                  aria-label={`Phóng to: ${g.title}`}
                >
                  <img
                    src={img(g.src)}
                    alt={`Hình minh họa — ${g.title} Emerald Bao Vinh`}
                    loading="lazy"
                    decoding="async"
                  />
                </button>
                <figcaption>
                  <strong>
                    Hình minh họa · {g.kind === 'model' ? 'Mô hình' : 'Phối cảnh 3D'}
                  </strong>
                  <br />
                  {g.title} — {g.desc}
                </figcaption>
              </figure>
            )
          })}
        </div>
      </section>
      {lightbox !== null ? (
        <Lightbox
          images={GALLERY_3D.map((g) => ({
            src: g.src,
            title: g.title,
            alt: `Hình minh họa — ${g.title} Emerald Bao Vinh`,
          }))}
          start={lightbox}
          onClose={() => setLightbox(null)}
        />
      ) : null}
    </main>
  )
}
