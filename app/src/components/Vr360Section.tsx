import { useUi } from '../context/UiContext'
import Vr360Player from './Vr360Player'

/**
 * Mục "Tham quan thực tế ảo VR360" trên trang chủ — ngay sau mục ảnh thật.
 * Không thêm vào lưới 8 thẻ "Chọn nội dung cần xem" (giữ đúng demo).
 */
export default function Vr360Section() {
  const { t } = useUi()
  return (
    <section className="vr-sec" aria-label={t('vrTitle')}>
      <div className="wrap">
        <div className="sec-head reveal">
          <div className="kicker">{t('vrKicker')}</div>
          <h2>{t('vrTitle')}</h2>
          <p className="lead">{t('vrSub')}</p>
        </div>
        <div className="reveal">
          <Vr360Player />
        </div>
      </div>
    </section>
  )
}
