import { useRef, useState } from 'react'
import { useUi } from '../context/UiContext'
import { img } from '../lib/assets'

/** Tour thực tế ảo VR360 của dự án (Pano2VR, vr360.com.vn). */
const TOUR_URL = 'https://vr360.com.vn/projects/bds_bao_vinh/'

/**
 * Các cảnh trong tour — lấy từ pano.xml của tour (03/12/2026):
 * node11 "Toàn Cảnh" (cảnh mở đầu), node9 "Tiện Ích", node10 "Mặt Bằng".
 * Chuyển cảnh bằng hash URL (#nodeId): trang tour đọc location.hash và gọi
 * pano.openNext() khi hash đổi — iframe KHÔNG tải lại, chuyển cảnh mượt
 * ngay trong trình xem (đã đọc kỹ index.html của tour để xác nhận).
 */
const SCENES = [
  { id: 'node11', label: 'Toàn Cảnh' },
  { id: 'node9', label: 'Tiện Ích' },
  { id: 'node10', label: 'Mặt Bằng' },
] as const

/**
 * Trình xem tour VR360 — click-to-load: chỉ tải iframe nặng khi khách bấm
 * xem, tránh làm chậm trang chủ. Khung 16:9, cao tối đa 75vh; có thanh chọn
 * cảnh, nút đóng tour, nút toàn màn hình, link mở tour ở tab mới và dòng
 * hướng dẫn thao tác. Màn hình chờ theo phong cách web (spinner + chữ
 * "Đang tải tour 360°…") che màn đen "Loading..." của trang tour gốc.
 * Ảnh bìa: preview.jpg chính thức của tour (640×480) — nếu file chưa lên
 * repo thì ảnh bìa ẩn, chỉ còn nút xem trên nền gradient (không hiện icon
 * ảnh vỡ).
 */
export default function Vr360Player({ large = false }: { large?: boolean }) {
  const { t } = useUi()
  const [loaded, setLoaded] = useState(false)
  const [scene, setScene] = useState<string>(SCENES[0].id)
  const [tourReady, setTourReady] = useState(false)
  const [coverHidden, setCoverHidden] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const readyTimer = useRef<number | null>(null)

  const sceneLabel = SCENES.find((s) => s.id === scene)?.label ?? ''

  const handleIframeLoad = () => {
    // Iframe tải xong + thêm 1,5 giây cho pano vẽ khung đầu tiên, rồi mới
    // mờ màn hình chờ đi (che màn đen "Loading..." của trang gốc).
    if (readyTimer.current) window.clearTimeout(readyTimer.current)
    readyTimer.current = window.setTimeout(() => setTourReady(true), 1500)
  }

  const goScene = (id: string) => {
    setScene(id)
    if (!loaded) setLoaded(true)
  }

  const closeTour = () => {
    if (readyTimer.current) window.clearTimeout(readyTimer.current)
    setLoaded(false)
    setTourReady(false)
  }

  const openFullscreen = () => {
    const el = stageRef.current as unknown as {
      requestFullscreen?: () => void
      webkitRequestFullscreen?: () => void
    } | null
    if (!el) return
    if (el.requestFullscreen) el.requestFullscreen()
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen()
  }

  return (
    <div className="vr-frame glass">
      <div className="vr-scenes" role="group" aria-label={t('vrScenes')}>
        <span>{t('vrScenes')}</span>
        {SCENES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`vr-scene${scene === s.id ? ' on' : ''}`}
            aria-pressed={scene === s.id}
            onClick={() => goScene(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div ref={stageRef} className={`vr-stage${large ? ' vr-large' : ''}`}>
        {loaded ? (
          <>
            <iframe
              src={`${TOUR_URL}#${scene}`}
              title={t('vrTitle')}
              loading="lazy"
              allow="fullscreen; accelerometer; gyroscope; xr-spatial-tracking"
              allowFullScreen
              onLoad={handleIframeLoad}
            />
            <div
              className={`vr-loading${tourReady ? ' hide' : ''}`}
              aria-hidden={tourReady}
            >
              <span className="vr-spinner" aria-hidden="true" />
              <b>{t('vrLoading')}</b>
              <small>{sceneLabel}</small>
            </div>
          </>
        ) : (
          <button
            type="button"
            className="vr-cover"
            onClick={() => setLoaded(true)}
            aria-label={t('vrWatch')}
          >
            {!coverHidden ? (
              <img
                src={img('vr360-preview.jpg')}
                alt={t('vrTitle')}
                loading="lazy"
                decoding="async"
                width={640}
                height={480}
                onError={() => setCoverHidden(true)}
              />
            ) : null}
            <span className="vr-play">
              <span className="vr-play-btn">▶</span>
              <b>{t('vrWatch')}</b>
              <small>{t('vrCoverNote')}</small>
            </span>
          </button>
        )}
      </div>
      {loaded ? (
        <>
          <div className="vr-bar">
            <button type="button" className="btn btn-outline" onClick={closeTour}>
              {t('vrClose')}
            </button>
            <button type="button" className="btn" onClick={openFullscreen}>
              {t('vrFullscreen')}
            </button>
            <a
              className="btn btn-outline"
              href={`${TOUR_URL}#${scene}`}
              target="_blank"
              rel="noreferrer"
            >
              {t('vrOpenNew')}
            </a>
          </div>
          <p className="vr-hint">{t('vrHint')}</p>
        </>
      ) : null}
    </div>
  )
}
