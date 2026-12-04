import type { CSSProperties } from 'react'
import PageTop from '../components/PageTop'
import VisitBookingForm from '../components/VisitBookingForm'
import { FAQ, MAPS_PIN_URL } from '../data/content'

const CARDS = [
  { title: '1 · Pháp lý từng căn', desc: 'Sổ hồng & giấy phép của đúng mã căn định mua.' },
  { title: '2 · Dòng tiền theo đợt', desc: 'Lấy lịch thanh toán bằng văn bản trước khi booking.' },
  { title: '3 · Xem thực tế', desc: 'Đến dự án xem đường, hướng căn, khu dân cư.' },
] as const

export default function KnowledgePage() {
  return (
    <main id="main" className="page">
      <PageTop
        kicker="Kiến thức mua đất"
        title="Kiểm tra 3 việc trước khi xuống tiền"
        current="/kien-thuc-lien-he"
      />
      <section className="section">
        <div className="grid3">
          {CARDS.map((c, i) => (
            <div
              key={c.title}
              className="value-card reveal"
              style={i > 0 ? ({ '--d': `${i * 0.1}s` } as CSSProperties) : undefined}
            >
              <h3 style={{ marginTop: 0 }}>{c.title}</h3>
              <p className="card-line">{c.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section" id="dang-ky">
        <div className="grid2" style={{ alignItems: 'start' }}>
          <div className="reveal">
            <div className="kicker">Câu hỏi thường gặp</div>
            <h2 style={{ margin: '14px 0 18px', fontSize: 30 }}>Giải đáp nhanh</h2>
            {FAQ.map((f, i) => (
              <details key={f.q} open={i === 0}>
                <summary>{f.q}</summary>
                {f.q === 'Dự án ở đâu?' ? (
                  <p>
                    Hóa Châu, trục 36m Nguyễn Văn Linh – Đặng Tất, TP Huế.{' '}
                    <a
                      href={MAPS_PIN_URL}
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontWeight: 800, color: '#075985' }}
                    >
                      Google Maps
                    </a>{' '}
                    · Đặt lịch: liên hệ phòng kinh doanh.
                  </p>
                ) : (
                  <p>{f.a}</p>
                )}
              </details>
            ))}
          </div>
          <VisitBookingForm />
        </div>
      </section>
    </main>
  )
}
