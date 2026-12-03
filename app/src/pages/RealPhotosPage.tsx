import { useState, type CSSProperties } from 'react'
import Lightbox from '../components/Lightbox'
import PageTop from '../components/PageTop'
import { FLYCAM } from '../data/content'
import { img } from '../lib/assets'

const STATUS = [
  'Đường nhựa nội khu đã hoàn thiện',
  'Vỉa hè & cây xanh đã trồng',
  'Các lô đất đã phân lô rõ ràng',
  'Hạ tầng nghiệm thu 100%',
] as const

export default function RealPhotosPage() {
  const [lightbox, setLightbox] = useState<number | null>(null)
  return (
    <main id="main" className="page">
      <PageTop
        kicker="Ảnh thực tế · Flycam"
        title="Hạ tầng đã hoàn thiện 100%"
        sub="Đường nhựa, vỉa hè, cây xanh đã xong — bấm ảnh để phóng to."
        current="/hinh-anh-thuc-te"
      />
      <section className="section">
        <div className="fly-grid">
          {FLYCAM.map((f, i) => (
            <div
              key={f.src}
              className="fly-card glass reveal-scale"
              style={i > 0 ? ({ '--d': '.12s' } as CSSProperties) : undefined}
            >
              <figure>
                <img
                  loading="lazy"
                  decoding="async"
                  className="fly-img"
                  src={img(f.src)}
                  alt={f.alt}
                  data-zoom
                  tabIndex={0}
                  role="button"
                  aria-label={`Phóng to ${f.title}`}
                  onClick={() => setLightbox(i)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setLightbox(i)
                  }}
                />
                <figcaption>
                  <span className="fly-badge">
                    <i></i> Ảnh thực tế · Flycam
                  </span>
                </figcaption>
              </figure>
              <h3>{f.title}</h3>
              <p className="card-line">{f.desc}</p>
            </div>
          ))}
        </div>

        <div className="fly-status reveal" aria-label="Trạng thái hạ tầng thực tế">
          {STATUS.map((s) => (
            <span key={s}>
              <span className="check">✓</span> {s}
            </span>
          ))}
        </div>
      </section>
      {lightbox !== null ? (
        <Lightbox
          images={FLYCAM.map((f) => ({ src: f.src, title: f.title, alt: f.alt }))}
          start={lightbox}
          onClose={() => setLightbox(null)}
        />
      ) : null}
    </main>
  )
}
