import PageTop from '../components/PageTop'
import { SITE } from '../data/content'

const MILESTONES = [
  'Hạ tầng nghiệm thu 100%',
  'Đủ điều kiện bán hàng',
  'Giấy phép xây dựng toàn dự án',
  'Sổ hồng riêng · Tường riêng – móng riêng',
] as const

export default function LegalPage() {
  return (
    <main id="main" className="page">
      <PageTop
        kicker="Pháp lý dự án"
        title="Đủ điều kiện bán · Sổ hồng riêng"
        sub="Hạ tầng nghiệm thu 100%."
        current="/phap-ly-tien-do"
      />
      <section className="section">
        <div className="card-grid">
          <div className="glass mini-card">
            <p className="step-num">1</p>
            <h3>Đã có giấy phép đủ điều kiện bán hàng</h3>
          </div>
          <div className="glass mini-card">
            <p className="step-num">2</p>
            <h3>Đã có giấy phép xây dựng của toàn bộ dự án</h3>
          </div>
          <div className="glass mini-card">
            <p className="step-num">3</p>
            <h3>Sổ hồng riêng từng căn</h3>
          </div>
          <div className="glass mini-card">
            <p className="step-num">4</p>
            <h3>Kết cấu tường riêng – móng riêng</h3>
            <p>Tăng tính độc lập cho từng căn nhà.</p>
          </div>
          <div className="glass mini-card">
            <p className="step-num">5</p>
            <h3>Hạ tầng dự án đã hoàn thiện, nghiệm thu 100%</h3>
          </div>
        </div>
      </section>
      <section className="section">
        <h2>Tiến độ & pháp lý — Các mốc đã hoàn thành</h2>
        <p className="muted">
          Số hiệu văn bản: đang cập nhật — nhận bản sao qua Zalo.
        </p>
        <ul className="check-list glass">
          {MILESTONES.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
        <p>• Đang mở bán GĐ1 — booking 50 triệu, CK 2%</p>
        <h3>Đối tác</h3>
        <p>
          Ngân hàng MB — bảo lãnh, vay tới 70%. REAL — đơn vị phân phối. Chủ đầu tư,
          thi công/thiết kế: đang cập nhật.
        </p>
        <p>
          Đặt lịch xem đất & nhà mẫu: liên hệ {SITE.contactName}{' '}
          <a href={SITE.hotlineTel}>{SITE.hotline}</a>.
        </p>
      </section>
    </main>
  )
}
