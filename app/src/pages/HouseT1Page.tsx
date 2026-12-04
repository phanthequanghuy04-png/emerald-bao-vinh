import { useState, type CSSProperties } from 'react'
import Lightbox from '../components/Lightbox'
import PageTop from '../components/PageTop'
import { img } from '../lib/assets'

const SPECS = [
  { label: 'Diện tích lô đất', value: '133 – 148,0 m²' },
  { label: 'Diện tích xây dựng', value: '88,89 m²' },
  { label: 'Mật độ xây dựng', value: '59,74% – 66,83%' },
  { label: 'Tầng cao', value: '3 tầng' },
  { label: 'Diện tích sàn', value: '256,07 m²' },
  { label: 'Kích thước', value: 'Ngang 7m · Dài 19m' },
] as const

const FLOORS = [
  { title: 'Tầng 1', desc: 'Gara trong nhà · Khách · Bếp.' },
  { title: 'Tầng 2', desc: '2 phòng ngủ · Sinh hoạt chung · WC.' },
  { title: 'Tầng 3', desc: 'Phòng ngủ · Sân thượng · Sân phơi.' },
] as const

const FP_ALT =
  'Mặt bằng căn điển hình T1 Emerald Bao Vinh: mặt bằng tầng 1, tầng 2, tầng 3 và mặt bằng mái'

export default function HouseT1Page() {
  const [lightbox, setLightbox] = useState(false)
  const [fpBroken, setFpBroken] = useState(false)
  return (
    <main id="main" className="page">
      <PageTop
        kicker="Nhà liền kề T1"
        title="7m × 19m · 3 tầng · 256 m² sàn"
        sub="Bấm ảnh mặt bằng để phóng to."
        current="/nha-mau-t1"
      />
      <section className="section">
        <div className="t1-head reveal">
          <div className="t1-badge">
            <span>Căn điển hình</span>
            <b>T1</b>
            <span>3 tầng · 256,07 m² sàn</span>
          </div>
          <div className="t1-specs">
            {SPECS.map((s) => (
              <div key={s.label} className="t1-spec">
                <span>{s.label}</span>
                <b>{s.value}</b>
              </div>
            ))}
          </div>
        </div>
        <div className="codes reveal">
          <b>Mã căn T1:</b> LK05: 7–13; 16–22 · LK13: 2; 3; 4 — liên hệ <b>phòng kinh doanh</b> để kiểm tra căn còn trống.
        </div>
        <figure className="reveal-scale" style={{ marginTop: 20 }}>
          <div className="fp-wrap">
            {fpBroken ? (
              <div className="img-fallback" role="status">
                <b>Mặt bằng căn T1 (7m × 19m)</b>
                <span>
                  Ảnh mặt bằng chưa tải được — liên hệ <b>phòng kinh doanh</b>
                  để nhận mặt bằng tầng 1 · 2 · 3 · mái, hoặc tải lại trang.
                </span>
              </div>
            ) : (
              <img
                loading="lazy"
                decoding="async"
                className="fp-img"
                src={img('floorplan-t1.webp')}
                alt={FP_ALT}
                data-zoom
                tabIndex={0}
                role="button"
                aria-label="Phóng to mặt bằng căn T1"
                onClick={() => setLightbox(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setLightbox(true)
                }}
                onError={() => setFpBroken(true)}
              />
            )}
          </div>
          <figcaption>
            Mặt bằng tầng 1 · tầng 2 · tầng 3 · mặt bằng mái — căn T1 (7m × 19m). Bấm
            để phóng to.
          </figcaption>
        </figure>
        <div className="grid3" style={{ marginTop: 22 }}>
          {FLOORS.map((f, i) => (
            <div
              key={f.title}
              className="value-card reveal"
              style={i > 0 ? ({ '--d': `${i * 0.1}s` } as CSSProperties) : undefined}
            >
              <h3 style={{ marginTop: 0 }}>{f.title}</h3>
              <p className="card-line">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>
      {lightbox ? (
        <Lightbox
          images={[
            {
              src: 'floorplan-t1.webp',
              title: 'Mặt bằng căn T1 (7m × 19m)',
              alt: FP_ALT,
            },
          ]}
          start={0}
          onClose={() => setLightbox(false)}
        />
      ) : null}
    </main>
  )
}
