import { useState } from 'react'
import Lightbox from '../components/Lightbox'
import PageTop from '../components/PageTop'
import { SITE } from '../data/content'
import { img } from '../lib/assets'

export default function HouseT1Page() {
  const [lightbox, setLightbox] = useState(false)
  return (
    <main id="main" className="page">
      <PageTop
        kicker="Nhà mẫu T1"
        title="Nhà liền kề T1 — 7m × 19m · 3 tầng · 256 m² sàn"
        sub="Bấm ảnh mặt bằng để phóng to."
        current="/nha-mau-t1"
      />
      <section className="section split">
        <div className="glass info-card">
          <h2>
            Căn điển hình T1 — 3 tầng · 256,07 m² sàn
          </h2>
          <dl className="lot-facts">
            <div>
              <dt>Diện tích lô đất</dt>
              <dd>133 – 148,0 m²</dd>
            </div>
            <div>
              <dt>Diện tích xây dựng</dt>
              <dd>88,89 m²</dd>
            </div>
            <div>
              <dt>Mật độ xây dựng</dt>
              <dd>59,74% – 66,83%</dd>
            </div>
            <div>
              <dt>Tầng cao</dt>
              <dd>3 tầng</dd>
            </div>
            <div>
              <dt>Diện tích sàn</dt>
              <dd>256,07 m²</dd>
            </div>
            <div>
              <dt>Kích thước</dt>
              <dd>Ngang 7m · Dài 19m</dd>
            </div>
          </dl>
          <p>
            Mã căn T1: LK05: 7–13; 16–22 · LK13: 2; 3; 4 — còn trống:{' '}
            <a href={SITE.hotlineTel}>{SITE.hotline}</a>
          </p>
        </div>
        <figure className="glass media-card">
          <button
            type="button"
            className="img-btn"
            onClick={() => setLightbox(true)}
            aria-label="Phóng to mặt bằng căn T1"
          >
            <img
              src={img('floorplan-t1.webp')}
              alt="Mặt bằng căn điển hình T1 Emerald Bao Vinh: mặt bằng tầng 1, tầng 2, tầng 3 và mặt bằng mái"
              loading="lazy"
              decoding="async"
            />
          </button>
          <figcaption>
            Mặt bằng tầng 1 · tầng 2 · tầng 3 · mặt bằng mái — căn T1 (7m × 19m). Bấm
            để phóng to.
          </figcaption>
        </figure>
      </section>
      <section className="section">
        <div className="card-grid">
          <div className="glass mini-card">
            <h3>Tầng 1</h3>
            <p>Gara trong nhà · Khách · Bếp.</p>
          </div>
          <div className="glass mini-card">
            <h3>Tầng 2</h3>
            <p>2 phòng ngủ · Sinh hoạt chung · WC.</p>
          </div>
          <div className="glass mini-card">
            <h3>Tầng 3</h3>
            <p>Phòng ngủ · Sân thượng · Sân phơi.</p>
          </div>
        </div>
      </section>
      {lightbox ? (
        <Lightbox
          images={[
            {
              src: 'floorplan-t1.webp',
              title: 'Mặt bằng căn T1 (7m × 19m)',
              alt: 'Mặt bằng căn điển hình T1 Emerald Bao Vinh: mặt bằng tầng 1, tầng 2, tầng 3 và mặt bằng mái',
            },
          ]}
          start={0}
          onClose={() => setLightbox(false)}
        />
      ) : null}
    </main>
  )
}
