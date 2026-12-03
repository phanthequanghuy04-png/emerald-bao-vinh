import { Link } from 'react-router-dom'
import { img } from '../lib/assets'
import { MAPS_PIN_URL, SITE } from '../data/content'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-in">
        <div className="footer-brand">
          <img src={img('logo.png')} alt="Emerald Bao Vinh" className="footer-logo" />
          <p className="footer-tag">Nhà phố 3 tầng · Hóa Châu, TP Huế.</p>
        </div>
        <div className="footer-col">
          <h3>Thông tin nhanh</h3>
          <ul>
            <li>Đất 133–158 m² · Booking 50 triệu — chiết khấu 2%</li>
            <li>MB bảo lãnh, vay tới 70%</li>
            <li>Sổ hồng riêng từng căn</li>
          </ul>
        </div>
        <div className="footer-col">
          <h3>Liên hệ & vị trí</h3>
          <ul>
            <li>
              Hotline:{' '}
              <a href={SITE.hotlineTel}>
                {SITE.hotline} ({SITE.contactName})
              </a>
            </li>
            <li>
              Facebook:{' '}
              <a href={SITE.facebook} target="_blank" rel="noreferrer">
                {SITE.facebookName}
              </a>
            </li>
            <li>Vị trí: Hóa Châu, TP. Huế</li>
            <li>
              <a href={MAPS_PIN_URL} target="_blank" rel="noreferrer">
                Xem trên Google Maps ↗
              </a>
            </li>
          </ul>
        </div>
        <div className="footer-col">
          <h3>Dự án</h3>
          <ul>
            <li>
              <Link to="/quy-can">Quỹ căn LK05 / LK13</Link>
            </li>
            <li>
              <Link to="/chinh-sach">Chính sách & vay MB 70%</Link>
            </li>
            <li>
              <Link to="/kien-thuc-lien-he">Đặt lịch xem đất</Link>
            </li>
          </ul>
        </div>
      </div>
      <p className="footer-note">
        Giá & chính sách theo đợt mở bán hiện hành — xác nhận qua hotline trước khi giao
        dịch.
      </p>
    </footer>
  )
}
