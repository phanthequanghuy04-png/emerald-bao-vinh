import LoanCalculator from '../components/LoanCalculator'
import PageTop from '../components/PageTop'
import { SITE } from '../data/content'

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
        <div className="card-grid">
          <div className="glass mini-card">
            <p className="step-num">01</p>
            <h3>Giữ chỗ 50 triệu</h3>
            <p>Ưu tiên chọn căn GĐ1.</p>
          </div>
          <div className="glass mini-card">
            <p className="step-num">02</p>
            <h3>Chiết khấu 2%</h3>
            <p>Tính trên giá căn khi đã có giá chính thức.</p>
          </div>
          <div className="glass mini-card">
            <p className="step-num">03</p>
            <h3>Vay MB 70%</h3>
            <p>Vốn ban đầu chỉ ~30%.</p>
          </div>
        </div>
        <div className="card-grid">
          <div className="glass mini-card">
            <h3>Vay MB tới 70%</h3>
            <p>
              Lãi suất và điều kiện phê duyệt do MB quyết định tại thời điểm vay. Dùng
              máy tính vay bên dưới để thử số trả mỗi tháng.
            </p>
          </div>
          <div className="glass mini-card">
            <h3>Thanh toán vốn tự có</h3>
            <p>
              Chưa công bố chiết khấu thanh toán sớm riêng — hỏi {SITE.contactName} để
              xác nhận chính sách và ngày hiệu lực.
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <h2>Giữ chỗ an toàn — 3 bước</h2>
        <ol className="steps-note big">
          <li>
            Chọn LK05 / LK13, kiểm tra còn trống qua{' '}
            <a href={SITE.hotlineTel}>{SITE.hotline}</a>.
          </li>
          <li>
            Xác nhận bằng văn bản: 50 triệu, thời hạn giữ chỗ, điều kiện hoàn/chuyển.
          </li>
          <li>Chỉ chuyển vào tài khoản đã xác nhận, giữ chứng từ.</li>
        </ol>
      </section>

      <section className="section">
        <LoanCalculator />
      </section>
    </main>
  )
}
