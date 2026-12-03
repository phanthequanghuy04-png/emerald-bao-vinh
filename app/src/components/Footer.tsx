import { Link } from 'react-router-dom'
import { img } from '../lib/assets'
import { MAPS_PIN_URL, SITE } from '../data/content'
import { useUi } from '../context/UiContext'

export default function Footer() {
  const { t } = useUi()
  return (
    <footer>
      <div className="wrap">
        <div className="f-grid">
          <div>
            <Link to="/" className="logo-box logo-footer" aria-label="Emerald Bao Vinh — về trang chủ">
              {/* Logo Emerald chữ trắng (logo-dark.png) cho nền footer tối — đúng demo:
                  demo nhúng logo Emerald trắng ở ô này, logo REAL chỉ ở ô logo-real bên dưới. */}
              <img
                src={img('logo-dark.png')}
                alt="Logo Emerald Bao Vinh"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
            </Link>
            <Link to="/" className="logo-box logo-real" aria-label="Emerald Bao Vinh — về trang chủ">
              <img
                src={img('logo-real.png')}
                alt="Logo REAL — Tạo nên cuộc sống thịnh vượng"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
            </Link>
            <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: '#E6FFFA' }}>
              <b style={{ color: '#fff' }}>EMERALD BAO VINH</b>
              <br />
              Nhà phố 3 tầng · Hóa Châu, TP Huế.
            </p>
          </div>
          <div>
            <h3 style={{ color: '#fff', fontSize: '16px', marginBottom: '10px' }}>
              {t('ftQuick')}
            </h3>
            <p style={{ fontSize: '13.5px', margin: 0 }}>
              Booking 50 triệu — chiết khấu 2%<br />
              MB bảo lãnh, vay tới 70%<br />
              Sổ hồng riêng từng căn
            </p>
          </div>
          <div>
            <h3 style={{ color: '#fff', fontSize: '16px', marginBottom: '10px' }}>
              {t('ftContact')}
            </h3>
            <p style={{ fontSize: '13.5px', margin: 0 }}>
              Hotline: <a href={SITE.hotlineTel}>{SITE.hotline}</a> ({SITE.contactName})
              <br />
              Zalo:{' '}
              <a href="https://zalo.me/0935059036" target="_blank" rel="noopener">
                {SITE.hotline}
              </a>
              <br />
              Facebook:{' '}
              <a href={SITE.facebook} target="_blank" rel="noopener">
                {SITE.facebookName}
              </a>
              <br />
              Vị trí: Hóa Châu, TP. Huế
              <br />
              <a href={MAPS_PIN_URL} target="_blank" rel="noopener">
                Xem trên Google Maps ↗
              </a>
            </p>
          </div>
        </div>
        <p
          style={{
            fontSize: '12.5px',
            color: '#D9ECE6',
            borderTop: '1px solid rgba(255,255,255,.18)',
            marginTop: '14px',
            paddingTop: '10px',
          }}
        >
          Giá &amp; chính sách theo đợt mở bán hiện hành — xác nhận qua hotline trước khi
          giao dịch.
        </p>
      </div>
    </footer>
  )
}
