import { useState } from 'react'
import Lightbox from '../components/Lightbox'
import PageTop from '../components/PageTop'
import { FLYCAM } from '../data/content'
import { img } from '../lib/assets'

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
        <div className="card-grid">
          {FLYCAM.map((f, i) => (
            <figure key={f.src} className="glass media-card">
              <button
                type="button"
                className="img-btn"
                onClick={() => setLightbox(i)}
                aria-label={`Phóng to: ${f.title}`}
              >
                <img src={img(f.src)} alt={f.alt} loading="lazy" decoding="async" />
              </button>
              <figcaption>
                <strong>{f.title}</strong>
                <br />
                {f.desc}
              </figcaption>
            </figure>
          ))}
        </div>
        <ul className="check-list glass">
          <li>Đường nhựa nội khu đã hoàn thiện</li>
          <li>Vỉa hè & cây xanh đã trồng</li>
          <li>Các lô đất đã phân lô rõ ràng</li>
          <li>Hạ tầng nghiệm thu 100%</li>
        </ul>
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
