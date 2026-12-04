import LoanCalculator from '../components/LoanCalculator'
import PageTop from '../components/PageTop'
import type { CSSProperties } from 'react'

const STEPS = [
  { n: '01', title: 'Giữ chỗ 50 triệu', desc: 'Ưu tiên chọn căn GĐ1.' },
  { n: '02', title: 'Chiết khấu 2%', desc: 'Tính trên giá căn khi đã có giá chính thức.' },
  { n: '03', title: 'Vay MB 70%', desc: 'Vốn ban đầu chỉ ~30%.' },
] as const

export default function PolicyPage() {
  return (
    <main id="main" className="page">
      <PageTop
        kicker="Chính sách bán hàng"
        title="Booking 50 triệu · CK 2% · Vay MB 70%"
        sub="Lịch đóng tiền theo đợt: nhận qua hotline trước khi chuyển tiền."
        current="/chinh-sach"
      />
      <section className="section">
        <div className="pay-grid">
          <div className="pay-card glass reveal">
            <h3>Vay MB tới 70%</h3>
            <b className="big2">Vay MB tới 70%</b>
            <p className="card-line">
              MB bảo lãnh — MB thẩm định hồ sơ &amp; lãi suất.
            </p>
            <details className="more">
              <summary>Xem thêm</summary>
              <p>
                Lãi suất và điều kiện phê duyệt do MB quyết định tại thời điểm vay. Dùng
                máy tính vay bên dưới để thử số trả mỗi tháng.
              </p>
            </details>
            <a className="btn btn-outline" href="#tai-chinh" style={{ marginTop: 10 }}>
              Thử tính khoản vay ↓
            </a>
          </div>
          <div
            className="pay-card glass reveal"
            style={{ '--d': '.1s' } as CSSProperties}
          >
            <h3>Thanh toán vốn tự có</h3>
            <b className="big2">Chiết khấu 2%</b>
            <p className="card-line">Tính trên giá căn khi đã có giá chính thức.</p>
            <details className="more">
              <summary>Xem thêm</summary>
              <p>
                Chưa công bố chiết khấu thanh toán sớm riêng — hỏi Em Hà để xác nhận
                chính sách và ngày hiệu lực.
              </p>
            </details>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="glass note-box reveal">
          <h3 style={{ fontSize: 18 }}>Giữ chỗ an toàn — 3 bước</h3>
          <ul>
            <li>
              <b>1:</b> Chọn LK05 / LK13, kiểm tra còn trống qua <b>phòng kinh doanh</b>.
            </li>
            <li>
              <b>2:</b> Xác nhận bằng văn bản: 50 triệu, thời hạn giữ chỗ, điều kiện
              hoàn/chuyển.
            </li>
            <li>
              <b>3:</b> Chỉ chuyển vào tài khoản đã xác nhận, giữ chứng từ.
            </li>
          </ul>
        </div>
      </section>

      <section className="section" id="tai-chinh">
        <div className="sec-head reveal">
          <div className="kicker">Chính sách &amp; tài chính</div>
          <h2>Booking 50 triệu — vay MB tới 70%</h2>
        </div>
        <div className="steps" style={{ marginBottom: 22 }}>
          {STEPS.map((s, i) => (
            <div
              key={s.n}
              className="step reveal"
              style={i > 0 ? ({ '--d': `${i * 0.1}s` } as CSSProperties) : undefined}
            >
              <b className="n">{s.n}</b>
              <h3>{s.title}</h3>
              <p className="card-line">{s.desc}</p>
            </div>
          ))}
        </div>
        <LoanCalculator />
      </section>
    </main>
  )
}
