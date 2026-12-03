import { useState } from 'react'
import PageTop from '../components/PageTop'
import VisitBookingForm from '../components/VisitBookingForm'
import { FAQ, SITE } from '../data/content'

export default function KnowledgePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  return (
    <main id="main" className="page">
      <PageTop
        kicker="Kiến thức mua đất"
        title="Kiểm tra 3 việc trước khi xuống tiền"
        sub="Kinh nghiệm mua đất · đăng ký tư vấn Em Hà."
        current="/kien-thuc-lien-he"
      />
      <section className="section">
        <div className="card-grid">
          <div className="glass mini-card">
            <p className="step-num">1 · Pháp lý từng căn</p>
            <p>Sổ hồng & giấy phép của đúng mã căn định mua.</p>
          </div>
          <div className="glass mini-card">
            <p className="step-num">2 · Dòng tiền theo đợt</p>
            <p>Lấy lịch thanh toán bằng văn bản trước khi booking.</p>
          </div>
          <div className="glass mini-card">
            <p className="step-num">3 · Xem thực tế</p>
            <p>Đến dự án xem đường, hướng căn, khu dân cư.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <h2>Câu hỏi thường gặp — Giải đáp nhanh</h2>
        <div className="faq-list">
          {FAQ.map((f, i) => (
            <div key={f.q} className="glass faq-item">
              <button
                type="button"
                className="faq-q"
                aria-expanded={openFaq === i}
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
              >
                {f.q}
                <span aria-hidden="true">{openFaq === i ? '−' : '+'}</span>
              </button>
              {openFaq === i ? <p className="faq-a">{f.a}</p> : null}
            </div>
          ))}
        </div>
      </section>

      <section className="section" id="dat-lich">
        <VisitBookingForm />
        <div className="glass contact-card">
          <h3>Liên hệ {SITE.contactName}</h3>
          <p>
            Hotline tư vấn ({SITE.contactName}):{' '}
            <a href={SITE.hotlineTel}>{SITE.hotline}</a>
          </p>
          <p>
            Facebook:{' '}
            <a href={SITE.facebook} target="_blank" rel="noreferrer">
              {SITE.facebookName}
            </a>
          </p>
          <p>
            Quét để chat Zalo — {SITE.hotlineDigits}. Hoặc bấm{' '}
            <a
              href={`https://zalo.me/${SITE.hotlineDigits}`}
              target="_blank"
              rel="noreferrer"
            >
              mở Zalo
            </a>
            .
          </p>
          <p className="muted small">
            Đăng nhập & đặt lịch không gửi SMS, không dùng mã OTP. Liên hệ:{' '}
            {SITE.hotline} · Facebook.
          </p>
        </div>
      </section>
    </main>
  )
}
