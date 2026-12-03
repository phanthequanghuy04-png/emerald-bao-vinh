import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useUi } from '../context/UiContext'
import { vrFile } from '../lib/assets'
import {
  VR_FLOORPLANS,
  VR_INFOS,
  VR_MAP,
  VR_PROJECT_INFO,
  VR_SCENES,
  vrTemplate,
  type VrHotspot,
  type VrSceneId,
} from '../lib/vrTourData'

/**
 * Tour VR360 RIÊNG của web — Pannellum 2.5.6 (MIT) tự host trong repo
 * (app/public/vr/pannellum/), ảnh toàn cảnh và ảnh tiện ích đã tải về host
 * trên web mình (vr/pano/, vr/assets/). KHÔNG còn iframe hay bất kỳ request
 * nào tới vr360.com.vn.
 *
 * Hiệu ứng riêng của web mình:
 * - chuyển cảnh mờ dần (sceneFadeDuration 800ms),
 * - mở đầu zoom nhẹ từ toàn cảnh (hfov 120) vào điểm bắt đầu (hfov 100),
 * - hotspot chuyển cảnh dạng nút tròn có mũi tên,
 * - nút chọn cảnh / panel / zoom có animation theo design system,
 * - panel thông tin / tiện ích / bản đồ / mặt bằng trượt mở mượt mà.
 *
 * Hotspot thông tin làm GIỐNG skin gốc Pano2VR (Huy đổi hướng 17:28):
 * chấm trắng 6px + vòng lan `spread`, line trắng 2px kéo lên tới nhãn
 * pill gradient teal chỉ hiện tên (base 170px / v1 125px / v2 230px —
 * xem VR_TEMPLATE_BY_TITLE trong vrTourData.ts); chỉ hiện khi hotspot
 * ở dải giữa màn hình (pxp 30–70, tính theo vị trí trên màn hình mỗi
 * frame), chấm hiện ngay, line + nhãn scale dần 1s. Bấm vào chấm/nhãn
 * vẫn mở panel chi tiết của web mình (bản gốc bấm không làm gì).
 * Nút → chuyển cảnh giữ nguyên kiểu của web (không có line, luôn hiện
 * như bản gốc ht_node_a).
 *
 * Ảnh 360° là ảnh của dự án (ảnh 360 duy nhất hiện có); muốn ảnh 360 hoàn
 * toàn mới phải chụp lại tại công trường bằng máy 360.
 */

interface PannellumViewer {
  loadScene: (sceneId: string, pitch?: number, yaw?: number, hfov?: number) => void
  on: (event: string, cb: (id?: string) => void) => void
  getHfov: () => number
  getYaw: () => number
  getPitch: () => number
  setHfov: (hfov: number, animate?: boolean) => void
  lookAt: (pitch: number, yaw: number, hfov: number, animate?: boolean) => void
  toggleFullscreen: () => void
  destroy: () => void
}

declare global {
  interface Window {
    pannellum?: {
      viewer: (container: HTMLElement, config: Record<string, unknown>) => PannellumViewer
    }
  }
}

type PanelState =
  | { kind: 'info'; hotspot: VrHotspot }
  | { kind: 'amenities' }
  | { kind: 'floorplan' }
  | { kind: 'map' }
  | { kind: 'project' }

/** Nạp Pannellum (js + css tự host) một lần duy nhất. */
let pannellumPromise: Promise<NonNullable<Window['pannellum']>> | null = null
function loadPannellum(): Promise<NonNullable<Window['pannellum']>> {
  if (pannellumPromise) return pannellumPromise
  pannellumPromise = new Promise((resolve, reject) => {
    if (window.pannellum) {
      resolve(window.pannellum)
      return
    }
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = vrFile('pannellum/pannellum.css')
    document.head.appendChild(link)
    const script = document.createElement('script')
    script.src = vrFile('pannellum/pannellum.js')
    script.async = true
    script.onload = () => {
      if (window.pannellum) resolve(window.pannellum)
      else reject(new Error('pannellum not available'))
    }
    script.onerror = () => reject(new Error('pannellum load failed'))
    document.head.appendChild(script)
  })
  return pannellumPromise
}

const SCENE_LABEL_KEYS: Record<VrSceneId, string> = {
  'toan-canh': 'vrSceneOverview',
  'tien-ich': 'vrSceneAmenities',
  'mat-bang': 'vrSceneFloorplan',
}

/**
 * Dựng nội dung hotspot thông tin giống skin gốc: chấm + line + nhãn tên.
 * Pannellum gọi hàm này một lần khi tạo hotspot (createTooltipFunc);
 * KHÔNG dùng `text` nữa nên không còn tooltip hover mặc định — nhãn tên
 * luôn hiện (khi ở dải giữa màn hình) như bản gốc.
 */
function buildInfoHotspot(div: HTMLElement, args: unknown) {
  const { title } = (args as { title: string }) ?? { title: '' }
  const inner = document.createElement('span')
  inner.className = 'vr-hs-inner'
  const dot = document.createElement('span')
  dot.className = 'vr-hs-dot'
  const line = document.createElement('span')
  line.className = 'vr-hs-line'
  const label = document.createElement('span')
  label.className = 'vr-hs-label'
  label.textContent = title
  inner.append(dot, line, label)
  div.appendChild(inner)
}

export default function Vr360Player({ large = false }: { large?: boolean }) {
  const { t } = useUi()
  const [loaded, setLoaded] = useState(false)
  const [scene, setScene] = useState<VrSceneId>('toan-canh')
  const [tourReady, setTourReady] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [coverHidden, setCoverHidden] = useState(false)
  const [panel, setPanel] = useState<PanelState | null>(null)
  const [amenSel, setAmenSel] = useState<string>(VR_INFOS[0]?.id ?? '')
  const [fpSel, setFpSel] = useState<string>(VR_FLOORPLANS[0]?.id ?? '')
  const panoRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<PannellumViewer | null>(null)
  const sceneRef = useRef<VrSceneId>('toan-canh')
  const zoomedInRef = useRef(false)

  const sceneLabel = t(SCENE_LABEL_KEYS[scene])

  /** Tạo trình xem Pannellum khi khách bấm xem (click-to-load). */
  useEffect(() => {
    if (!loaded) return
    let cancelled = false
    let viewer: PannellumViewer | null = null
    let bandRaf = 0
    const safety = window.setTimeout(() => setTourReady(true), 9000)
    loadPannellum()
      .then((pannellum) => {
        if (cancelled || !panoRef.current) return
        const start = VR_SCENES.find((s) => s.id === sceneRef.current) ?? VR_SCENES[0]
        const scenes: Record<string, unknown> = {}
        for (const s of VR_SCENES) {
          scenes[s.id] = {
            title: s.label,
            type: 'equirectangular',
            panorama: vrFile(s.panorama),
            hfov: 120, // mở đầu rộng, rồi zoom nhẹ vào 100 (hiệu ứng mở đầu)
            pitch: s.pitch,
            yaw: s.yaw,
            hotSpots: s.hotspots.map((h) =>
              h.scene
                ? {
                    pitch: h.pitch,
                    yaw: h.yaw,
                    type: 'scene',
                    sceneId: h.scene,
                    text: `→ ${h.title}`,
                    cssClass: 'vr-hs-scene',
                  }
                : {
                    pitch: h.pitch,
                    yaw: h.yaw,
                    type: 'info',
                    cssClass:
                      'vr-hs' +
                      (vrTemplate(h.title) === 'base' ? '' : ` vr-hs-${vrTemplate(h.title)}`),
                    createTooltipFunc: buildInfoHotspot,
                    createTooltipArgs: { title: h.title },
                    clickHandlerFunc: (_e: unknown, args: unknown) => {
                      const hs = (args as { hotspot: VrHotspot }).hotspot
                      setPanel({ kind: 'info', hotspot: hs })
                    },
                    clickHandlerArgs: { hotspot: h },
                  },
            ),
          }
        }
        viewer = pannellum.viewer(panoRef.current, {
          default: {
            firstScene: start.id,
            sceneFadeDuration: 800,
            autoLoad: true,
            showControls: false,
            autoRotate: false,
            mouseZoom: true,
            draggable: true,
            disableKeyboardCtrl: false,
          },
          scenes,
        })
        viewerRef.current = viewer
        viewer.on('load', () => {
          setTourReady(true)
          // Hiệu ứng mở đầu: zoom nhẹ từ toàn cảnh vào điểm bắt đầu.
          if (!zoomedInRef.current) {
            zoomedInRef.current = true
            const sc = VR_SCENES.find((x) => x.id === sceneRef.current) ?? VR_SCENES[0]
            viewer?.lookAt(sc.pitch, sc.yaw, 100, true)
          }
        })
        viewer.on('scenechange', (id?: string) => {
          if (id && id !== sceneRef.current) {
            sceneRef.current = id as VrSceneId
            setScene(id as VrSceneId)
            // Chuyển cảnh (kể cả bấm nút → trên hotspot) thì đóng panel chi tiết.
            setPanel(null)
          }
        })
        // Hiện/ẩn hotspot theo dải giữa màn hình (giống logic pxp 30–70
        // của skin gốc): chỉ tính lại khi góc nhìn đổi, chỉ ghi class khi
        // đổi trạng thái. Pannellum tự ẩn hotspot sau lưng camera
        // (visibility:hidden) — vòng này tôn trọng trạng thái đó.
        let lastYaw = Number.NaN
        let lastPitch = Number.NaN
        let lastHfov = Number.NaN
        const tickBand = () => {
          bandRaf = requestAnimationFrame(tickBand)
          const root = panoRef.current
          const v = viewerRef.current
          if (!root || !v) return
          const yaw = v.getYaw()
          const pitch = v.getPitch()
          const hfov = v.getHfov()
          if (yaw === lastYaw && pitch === lastPitch && hfov === lastHfov) return
          lastYaw = yaw
          lastPitch = pitch
          lastHfov = hfov
          const rect = root.getBoundingClientRect()
          if (!rect.width) return
          root.querySelectorAll<HTMLElement>('.vr-hs').forEach((el) => {
            const r = el.getBoundingClientRect()
            const pxp = ((r.left + r.width / 2 - rect.left) / rect.width) * 100
            const inBand = el.style.visibility !== 'hidden' && pxp > 30 && pxp < 70
            if ((el.dataset.inBand === '1') !== inBand) {
              el.dataset.inBand = inBand ? '1' : '0'
              el.classList.toggle('vr-hs-in', inBand)
            }
          })
        }
        bandRaf = requestAnimationFrame(tickBand)
      })
      .catch(() => setLoadError(true))
    return () => {
      cancelled = true
      window.clearTimeout(safety)
      if (bandRaf) cancelAnimationFrame(bandRaf)
      viewer?.destroy()
      viewerRef.current = null
    }
  }, [loaded])

  const goScene = (id: VrSceneId) => {
    sceneRef.current = id
    setScene(id)
    // Chuyển cảnh bằng tab chọn cảnh thì đóng panel chi tiết.
    setPanel(null)
    const sc = VR_SCENES.find((s) => s.id === id)
    if (viewerRef.current && sc) {
      viewerRef.current.loadScene(id, sc.pitch, sc.yaw, 100)
    } else if (!loaded) {
      setLoaded(true)
    }
  }

  const closeTour = () => {
    zoomedInRef.current = false
    setLoaded(false)
    setTourReady(false)
    setPanel(null)
    setLoadError(false)
  }

  const zoomBy = (delta: number) => {
    const v = viewerRef.current
    if (!v) return
    v.setHfov(Math.max(50, Math.min(120, v.getHfov() + delta)), true)
  }

  const openFullscreen = () => {
    viewerRef.current?.toggleFullscreen()
  }

  const togglePanel = (kind: PanelState['kind']) => {
    setPanel((cur) => (cur && cur.kind === kind ? null : { kind } as PanelState))
  }

  const panelTitle =
    panel?.kind === 'info'
      ? panel.hotspot.title
      : panel?.kind === 'amenities'
        ? t('vrAmenities')
        : panel?.kind === 'floorplan'
          ? t('vrFloorplan')
          : panel?.kind === 'map'
            ? t('vrMap')
            : panel?.kind === 'project'
              ? t('vrProjectInfo')
              : ''
  const amen = VR_INFOS.find((a) => a.id === amenSel) ?? VR_INFOS[0]
  const fp = VR_FLOORPLANS.find((f) => f.id === fpSel) ?? VR_FLOORPLANS[0]

  return (
    <div className="vr-frame glass">
      <div className="vr-scenes" role="group" aria-label={t('vrScenes')}>
        <span>{t('vrScenes')}</span>
        {VR_SCENES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`vr-scene${scene === s.id ? ' on' : ''}`}
            aria-pressed={scene === s.id}
            onClick={() => goScene(s.id)}
          >
            {t(SCENE_LABEL_KEYS[s.id])}
          </button>
        ))}
      </div>
      <div className={`vr-stage${large ? ' vr-large' : ''}`}>
        {loaded ? (
          <>
            <div ref={panoRef} className="vr-pano" aria-label={t('vrTitle')} />
            <div
              className={`vr-loading${tourReady ? ' hide' : ''}`}
              aria-hidden={tourReady}
            >
              <span className="vr-spinner" aria-hidden="true" />
              <b>{loadError ? t('vrCoverNote') : t('vrLoading')}</b>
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
                src={vrFile('pano/cover.webp')}
                alt={t('vrTitle')}
                loading="lazy"
                decoding="async"
                width={1280}
                height={720}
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
            <button
              type="button"
              className={`btn btn-outline${panel?.kind === 'amenities' ? ' vr-bar-on' : ''}`}
              onClick={() => togglePanel('amenities')}
              aria-pressed={panel?.kind === 'amenities'}
            >
              {t('vrAmenities')}
            </button>
            <button
              type="button"
              className={`btn btn-outline${panel?.kind === 'floorplan' ? ' vr-bar-on' : ''}`}
              onClick={() => togglePanel('floorplan')}
              aria-pressed={panel?.kind === 'floorplan'}
            >
              {t('vrFloorplan')}
            </button>
            <button
              type="button"
              className={`btn btn-outline${panel?.kind === 'map' ? ' vr-bar-on' : ''}`}
              onClick={() => togglePanel('map')}
              aria-pressed={panel?.kind === 'map'}
            >
              {t('vrMap')}
            </button>
            <button
              type="button"
              className={`btn btn-outline${panel?.kind === 'project' ? ' vr-bar-on' : ''}`}
              onClick={() => togglePanel('project')}
              aria-pressed={panel?.kind === 'project'}
            >
              {t('vrProjectInfo')}
            </button>
            <button
              type="button"
              className="btn btn-outline vr-zoom"
              onClick={() => zoomBy(12)}
              aria-label={t('vrZoomOut')}
            >
              −
            </button>
            <button
              type="button"
              className="btn btn-outline vr-zoom"
              onClick={() => zoomBy(-12)}
              aria-label={t('vrZoomIn')}
            >
              +
            </button>
            <button type="button" className="btn" onClick={openFullscreen}>
              {t('vrFullscreen')}
            </button>
            <button type="button" className="btn btn-outline" onClick={closeTour}>
              {t('vrClose')}
            </button>
          </div>
          <p className="vr-hint">{t('vrHint')}</p>
          {panel ? (
            <div className="vr-panel" key={panel.kind + (panel.kind === 'info' ? panel.hotspot.id : '')}>
              <div className="vr-panel-head">
                <h4>{panelTitle}</h4>
                <button
                  type="button"
                  className="vr-panel-close"
                  onClick={() => setPanel(null)}
                  aria-label={t('vrClosePanel')}
                >
                  ✕
                </button>
              </div>
              {panel.kind === 'info' ? (
                <div className="vr-info">
                  <div className="vr-info-actions">
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => setPanel({ kind: 'map' })}
                    >
                      {t('vrViewMap')}
                    </button>
                    <Link to="/kien-thuc-lien-he" className="btn">
                      {t('bookVisit')}
                    </Link>
                  </div>
                </div>
              ) : panel.kind === 'amenities' ? (
                <div className="vr-amenities">
                  <p className="vr-panel-note">{t('vrAmenitiesNote')}</p>
                  {amen ? (
                    <figure className="vr-amen-view">
                      <img src={vrFile(amen.image)} alt={amen.title} loading="lazy" decoding="async" />
                      <figcaption>{amen.title}</figcaption>
                    </figure>
                  ) : null}
                  <div className="vr-amen-grid">
                    {VR_INFOS.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        className={`vr-amen${a.id === amenSel ? ' on' : ''}`}
                        onClick={() => setAmenSel(a.id)}
                        aria-pressed={a.id === amenSel}
                      >
                        <img src={vrFile(a.image)} alt="" loading="lazy" decoding="async" />
                        <span>{a.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : panel.kind === 'floorplan' ? (
                <div className="vr-floorplan">
                  <div className="vr-fp-chips" role="group" aria-label={t('vrFloorplan')}>
                    {VR_FLOORPLANS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={`vr-fp-chip${f.id === fpSel ? ' on' : ''}`}
                        aria-pressed={f.id === fpSel}
                        onClick={() => setFpSel(f.id)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  {fp ? (
                    <figure className="vr-fp-view">
                      <img src={vrFile(fp.file)} alt={fp.label} loading="lazy" decoding="async" />
                      <figcaption>{fp.label}</figcaption>
                    </figure>
                  ) : null}
                </div>
              ) : panel.kind === 'map' ? (
                <div className="vr-map">
                  <div className="vr-map-view">
                    <img src={vrFile(VR_MAP)} alt={t('vrMap')} loading="lazy" decoding="async" />
                  </div>
                  <a className="btn btn-outline" href={vrFile(VR_MAP)} target="_blank" rel="noreferrer">
                    {t('vrOpenImage')} ↗
                  </a>
                </div>
              ) : (
                <div className="vr-project">
                  {VR_PROJECT_INFO.map((info) => (
                    <figure key={info.id} className="vr-project-item">
                      <img src={vrFile(info.file)} alt={info.label} loading="lazy" decoding="async" />
                      <figcaption>{info.label}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
