import { Link } from 'react-router-dom'
import PageTop from '../components/PageTop'
import Vr360Player from '../components/Vr360Player'
import { useUi } from '../context/UiContext'

/**
 * Trang riêng tour VR360 — /vr360. Tour riêng của web (Pannellum tự host,
 * ảnh 360 và ảnh tiện ích đã tải về host trên web mình), khung lớn hơn.
 */
export default function Vr360Page() {
  const { t } = useUi()
  return (
    <main id="main" className="page">
      <PageTop
        kicker={t('vrKicker')}
        title={t('vrTitle')}
        sub={t('vrSub')}
        current="/vr360"
      />
      <section className="section">
        <div className="wrap">
          <div className="reveal" style={{ marginBottom: 18 }}>
            <Link to="/" className="btn btn-outline">
              {t('backHome')}
            </Link>
          </div>
          <div className="reveal">
            <Vr360Player large />
          </div>
          <div className="vr-cta glass reveal">
            <h3>{t('vrCtaTitle')}</h3>
            <p>{t('vrCtaText')}</p>
            <div className="vr-cta-btns">
              <Link to="/kien-thuc-lien-he" className="btn">
                {t('bookVisit')}
              </Link>
              <Link to="/kien-thuc-lien-he" className="btn btn-outline">
                {t('vrCtaCall')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
