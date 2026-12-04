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
  const [broken, setBroken] = useState<ReadonlySet<string>>(new Set())
  return (
    <main id="main" className="page">
      <PageTop
        kicker="Ảnh thực tế · Flycam"
        title="Hạ tầng đã hoàn thiện 100%"
        sub="Đường nhựa, vỉa hè, cây xanh đã xong — bấm ảnh để phóng to."
        current="/hinh-anh-thuc-te"
      />
      <section className="section">
        {(FLYCAM as readonly unknown[]).length === 0 ? (
          <div className="glass note-box" role="status">
            <h3 style={{ fontSize: 19 }}>Ảnh thực tế đang cập nhật</h3>
            <p style={{ color: 'var(--muted)', fontSize: '14.5px', margin: '6px 0 0' }}>
              Hạ tầng đã nghiệm thu 100% — liên hệ <b>phòng kinh doanh</b> để
              nhận ảnh flycam mới nhất hoặc đặt lịch xem trực tiếp tại dự án.
            </p>
          </div>
        ) : (
          <div className="fly-grid">
            {FLYCAM.map((f, i) => (
              <div
                key={f.src}
                className="fly-card glass reveal-scale"
                style={i > 0 ? ({ '--d': '.12s' } as CSSProperties) : undefined}
              >
                <figure>
                  {broken.has(f.src) ? (
                    <div className="img-fallback" role="status">
                      <b>{f.title}</b>
                      <span>Ảnh chưa tải được — bấm để xem lại hoặc tải lại trang.</span>
                    </div>
                  ) : (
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
                      onError={() =>
                        setBroken((prev) => new Set(prev).add(f.src))
                      }
                    />
                  )}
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
        )}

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
