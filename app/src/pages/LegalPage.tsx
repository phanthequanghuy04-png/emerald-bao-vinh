import { Link } from 'react-router-dom'
import PageTop from '../components/PageTop'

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
        showHead={false}
      />
      <section id="phap-ly">
        <div className="wrap grid2">
          <div className="reveal">
            <div className="kicker">Pháp lý dự án</div>
            <h2 style={{ margin: '14px 0 12px' }}>Đủ điều kiện bán · Sổ hồng riêng</h2>
            <p className="lead">Hạ tầng nghiệm thu 100%.</p>
          </div>
          <ul className="legal-list reveal">
          <li>
            <span className="num">1</span>
            <span>
              Đã có giấy phép <b>đủ điều kiện bán hàng</b>
            </span>
          </li>
          <li>
            <span className="num">2</span>
            <span>
              Đã có <b>giấy phép xây dựng</b> của toàn bộ dự án
            </span>
          </li>
          <li>
            <span className="num">3</span>
            <span>
              <b>Sổ hồng riêng</b> từng căn
            </span>
          </li>
          <li>
            <span className="num">4</span>
            <span>
              Kết cấu <b>tường riêng – móng riêng</b>, tăng tính độc lập cho từng căn
              nhà
            </span>
          </li>
          <li>
            <span className="num">5</span>
            <span>
              <b>Hạ tầng dự án đã hoàn thiện, nghiệm thu 100%</b>
            </span>
          </li>
        </ul>
        </div>
      </section>
      <section className="section" id="tien-do">
        <div className="sec-head reveal">
          <div className="kicker">Tiến độ &amp; pháp lý</div>
          <h2>Các mốc đã hoàn thành</h2>
          <p className="lead">Số hiệu văn bản: đang cập nhật — nhận bản sao qua Zalo.</p>
        </div>
        <div className="grid2" style={{ alignItems: 'start' }}>
          <ul className="timeline reveal">
            {MILESTONES.map((m) => (
              <li key={m} className="glass">
                <span className="tl-dot">✓</span>
                <span>
                  <b>{m}</b>
                </span>
              </li>
            ))}
            <li className="glass">
              <span className="tl-dot">•</span>
              <span>
                <b>Đang mở bán GĐ1 — booking 50 triệu, CK 2%</b>
              </span>
            </li>
          </ul>
          <div className="reveal">
            <div className="glass note-box" style={{ marginTop: 0 }}>
              <h3 style={{ fontSize: 18 }}>Đặt lịch xem đất &amp; nhà mẫu</h3>
              <p className="card-line">Chọn ngày/giờ trong form — Em Hà gọi lại xác nhận.</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                <Link className="btn" to="/kien-thuc-lien-he">
                  Đặt lịch xem đất
                </Link>
              </div>
            </div>
            <details
              className="more glass"
              style={{ padding: '16px 20px', borderRadius: 20 }}
            >
              <summary>Xem thêm: đối tác</summary>
              <ul>
                <li>
                  <b>Ngân hàng MB</b> — bảo lãnh, vay tới 70%.
                </li>
                <li>
                  <b>REAL</b> — đơn vị phân phối.
                </li>
                <li>Chủ đầu tư, thi công/thiết kế: đang cập nhật.</li>
              </ul>
            </details>
          </div>
        </div>
      </section>
    </main>
  )
}
