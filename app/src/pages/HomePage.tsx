import { Link } from 'react-router-dom'
import ExploreNav from '../components/ExploreNav'
import GoogleMap from '../components/GoogleMap'
import { AMENITIES, SITE } from '../data/content'
import { img } from '../lib/assets'

const TICKER = [
  'BOOKING 50 TRIỆU — CK 2%',
  'MB VAY TỚI 70%',
  'SỔ HỒNG RIÊNG',
]

export default function HomePage() {
  return (
    <main id="main">
      {/* Hero — chỉ lấy thông tin chữ từ poster, không dùng ảnh poster. */}
      <section className="hero glass">
        <p className="hero-eyebrow">
          Emerald Bao Vinh • Mở bán Giai đoạn 1 •
        </p>
        <p className="hero-badge">✦ CHÍNH THỨC MỞ BÁN — Nhận Booking</p>
        <h1>
          Dự án Emerald Bao Vinh
          <span>Nhà phố 3 tầng · Hóa Châu, Bắc TP Huế · Đang mở bán GĐ1.</span>
        </h1>
        <div className="hero-ticker" aria-hidden="true">
          {[...TICKER, ...TICKER].map((t, i) => (
            <span key={i}>✦ {t}</span>
          ))}
        </div>
        <div className="hero-stats">
          <div className="hero-stat">
            <strong>Sổ hồng riêng từng căn</strong>
            <span>Giá liên hệ Em Hà</span>
          </div>
          <div className="hero-stat">
            <strong>Nhà thô 3 tầng</strong>
            <span>256,07 m² sàn · 4PN / 4WC</span>
          </div>
          <div className="hero-stat">
            <strong>Diện tích 133 m²</strong>
            <span>Đất 133–158 m²</span>
          </div>
          <div className="hero-stat">
            <strong>Ngân hàng hỗ trợ 70%</strong>
            <span>MB bảo lãnh</span>
          </div>
        </div>
        <div className="hero-ctas">
          <Link to="/kien-thuc-lien-he" className="btn-primary">
            Đặt lịch xem đất
          </Link>
          <Link to="/quy-can" className="btn-ghost">
            Xem quỹ căn
          </Link>
          <a href={SITE.hotlineTel} className="btn-ghost">
            ☎ {SITE.hotline} ({SITE.contactName})
          </a>
        </div>
        <ul className="hero-points">
          <li>
            <strong>Vị trí đắc địa</strong> phía Bắc TP Huế
          </li>
          <li>
            <strong>Hạ tầng</strong> hoàn thiện
          </li>
          <li>
            <strong>Khu dân cư</strong> hiện hữu, sầm uất
          </li>
          <li>
            <strong>Pháp lý</strong> rõ ràng
          </li>
        </ul>
      </section>

      {/* Mục chọn nội dung ngay sau hero. */}
      <ExploreNav current="/" />

      <section className="section">
        <p className="section-kicker">Tổng quan dự án</p>
        <h2 className="section-title">Vì sao Emerald Bao Vinh đáng chọn?</h2>
        <div className="card-grid">
          <div className="glass mini-card">
            <h3>Mặt tiền trục 36m</h3>
            <p>Nguyễn Văn Linh – Đặng Tất, Hóa Châu.</p>
          </div>
          <div className="glass mini-card">
            <h3>Booking 50 triệu — CK 2%</h3>
            <p>Giữ vị trí đẹp ngay từ GĐ1.</p>
          </div>
          <div className="glass mini-card">
            <h3>MB bảo lãnh — vay 70%</h3>
            <p>Vốn ban đầu chỉ từ ~30%.</p>
          </div>
          <div className="glass mini-card">
            <h3>Sổ hồng riêng từng căn</h3>
            <p>Tường riêng – móng riêng.</p>
          </div>
        </div>
      </section>

      <section className="section split">
        <figure className="glass media-card">
          <img
            src={img('interior-living.webp')}
            alt="Phối cảnh nội thất phòng khách liền bếp hiện đại trong căn nhà phố Emerald Bao Vinh"
            loading="lazy"
            decoding="async"
          />
          <figcaption>Phối cảnh nội thất phòng khách — bếp trong căn điển hình</figcaption>
        </figure>
        <div className="glass info-card">
          <h2>Nhà phố 3 tầng, công năng đầy đủ cho gia đình</h2>
          <ul className="check-list">
            <li>
              <strong>Đất:</strong> 133–158 m² (ngang 7–7,5 m)
            </li>
            <li>
              <strong>Xây dựng:</strong> 256 m² sàn, 3 tầng
            </li>
            <li>
              <strong>Công năng:</strong> 4 phòng ngủ, 4 WC
            </li>
            <li>Phòng khách, bếp, sân thượng, sân phơi</li>
            <li>Gara ô tô riêng ngay trong nhà</li>
            <li>Đường quy hoạch trước nhà 13,5 m</li>
          </ul>
          <Link to="/nha-mau-t1" className="btn-primary">
            Xem nhà mẫu T1 →
          </Link>
        </div>
      </section>

      <section className="section split reverse">
        <figure className="glass media-card">
          <img
            src={img('render-overview.webp')}
            alt="Phối cảnh tổng thể dự án Emerald Bao Vinh nhìn từ trên cao với công viên và clubhouse ở trung tâm"
            loading="lazy"
            decoding="async"
          />
          <figcaption>Phối cảnh tổng thể dự án — công viên, clubhouse & hồ bơi ở lõi trung tâm</figcaption>
        </figure>
        <div className="glass info-card">
          <h2>Tiện ích nội khu — Hơn 45 tiện ích nội khu</h2>
          <ul className="amenity-list">
            {AMENITIES.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <p className="muted">
            Gọi{' '}
            <a href={SITE.hotlineTel}>
              {SITE.hotline} ({SITE.contactName})
            </a>{' '}
            để nhận bảng kê tiện ích đầy đủ và mặt bằng tổng thể.
          </p>
        </div>
      </section>

      <section className="section">
        <p className="section-kicker">Vị trí</p>
        <h2 className="section-title">Hóa Châu — 15 phút tới trung tâm Huế</h2>
        <GoogleMap />
      </section>
    </main>
  )
}
