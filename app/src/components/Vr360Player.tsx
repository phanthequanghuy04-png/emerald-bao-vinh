import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useUi } from '../context/UiContext'
import { vrFile } from '../lib/assets'
import {
  VR_AMENITY_ICONS,
  VR_DEFAULT_VFOV,
  VR_FLOORPLANS,
  VR_INFOS,
  VR_MAP,
  VR_MAX_HFOV,
  VR_MIN_HFOV,
  VR_PROJECT_INFO,
  VR_SCENES,
  VR_SCENE_PREVIEW,
  vrHfovForAspect,
  type VrAmenityIcon,
  type VrHotspot,
  type VrSceneId,
} from '../lib/vrTourData'
import Lightbox from './Lightbox'

/**
 * Tour VR360 RIÊNG của web — Pannellum 2.5.6 (MIT) tự host trong repo
 * (app/public/vr/pannellum/), ảnh toàn cảnh và ảnh tiện ích đã tải về host
 * trên web mình (vr/pano/, vr/assets/). KHÔNG còn iframe hay bất kỳ request
 * nào tới vr360.com.vn.
 *
 * THIẾT KẾ MỚI (Huy chốt 18:04 — làm ĐẸP HƠN tour gốc, không sao chép y hệt):
 * design system của web — Hero-Centric + Glassmorphism, teal #0F766E /
 * #14B8A6, CTA #0369A1, thẻ thủy tinh bo tròn, animation mượt.
 * - Hotspot thông tin: chấm thủy tinh teal có vòng lan mềm (không còn chấm
 *   trắng 6px + pill teal đặc của gốc), line mảnh 1.5px dài 84px thống nhất,
 *   nhãn pill thủy tinh khói bo tròn chỉ hiện tên. Mặc định CHỈ HIỆN CHẤM
 *   (khi hotspot còn trong khung nhìn — cổng pxp 30–70 cũ đã BỎ, vì ở
 *   Tiện Ích/Mặt Bằng mở đầu có 0 hotspot trong dải nên không thấy gì);
 *   line + nhãn CHỈ hiện khi di chuột vào (desktop), focus bàn phím, hoặc
 *   chạm (mobile: chạm 1 hiện nhãn, chạm 2 mở panel, chạm ra ngoài ẩn).
 *   Hành vi hover/chạm này là YÊU CẦU MỚI của Huy — bản gốc hiện cả
 *   chấm+line+nhãn cho mọi hotspot trong dải 30–70 nên mới rối như ảnh Huy
 *   gửi (xem báo cáo điều tra A6).
 * - Nút chuyển cảnh: ý tưởng ht_node_a của gốc (vòng tròn + ảnh preview +
 *   tên cảnh) làm lại kiểu thủy tinh — preview là ảnh pano của cảnh đích
 *   (file đã có trong repo), hover nở 140px + tên cảnh; mobile scale 0.8.
 * - Icon tiện ích: lớp 31 customHotspots ở cảnh Tiện Ích (node9) theo đúng
 *   map gốc (vrTourData.ts VR_AMENITY_ICONS): vòng tròn số thứ tự, nền teal
 *   #0a6a6f viền trắng, bấm mở ảnh ở chế độ full (Lightbox).
 * - Góc camera: hfov TÍNH ĐỘNG theo aspect khung từ một vFov
 *   (VR_DEFAULT_VFOV) — không hard-code một hfov cho mọi khổ màn hình.
 *   Cảnh Mặt Bằng mở đầu yaw -166 / pitch -60 (suy luận A4, đã kiểm chứng
 *   bằng phép chiếu 3D: Trường tiểu học + Cầu số 1 đều trong khung lúc mở).
 *   Số fov GỐC chính xác chưa đo được từ file nên cần đo live rồi chỉnh
 *   một dòng VR_DEFAULT_VFOV.
 * - Chợ Bao Vinh: GIỮ NGUYÊN yaw/pitch ở cả 3 cảnh (Toàn Cảnh 26.5/-19.1
 *   đã khớp tuyệt đối pano.xml; Tiện Ích -77,21° / Mặt Bằng -100,5° chưa
 *   xác định được từ file). Nếu chấm hiển thị sai vị trí thì lỗi nằm ở
 *   KHUNG ẢNH (ảnh equirect lệch yaw khi ghép / quy ước dấu bị đảo), không
 *   phải ở con số — không tự sửa riêng yaw khi chưa có phép đo pixel
 *   song song với tour gốc (báo cáo A3).
 * - KHÔNG tự xoay: autoRotate:false (cả gốc autoRotateOnStart:false và
 *   code mình). Cảm giác "tự xoay" sau khi kéo là QUÁN TÍNH KÉO mặc định
 *   của Pannellum (friction 0.15: sau khi thả chuột, vận tốc yaw/pitch
 *   còn trôi rồi tắt dần) + hiệu ứng zoom mở đầu lookAt(…,100,true);
 *   không đổi hành vi này.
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
  setUpdate: (update: boolean) => void
  getRenderer: () => {
    render: (pitch: number, yaw: number, hfov: number, opts: Record<string, unknown>) => void
  } | undefined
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

type LightboxState = { images: { src: string; title: string }[]; start: number }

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

export default function Vr360Player({ large = false }: { large?: boolean }) {
  const { t } = useUi()
  const [loaded, setLoaded] = useState(false)
  const [scene, setScene] = useState<VrSceneId>('toan-canh')
  const [tourReady, setTourReady] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [coverHidden, setCoverHidden] = useState(false)
  const [panel, setPanel] = useState<PanelState | null>(null)
  const [lightbox, setLightbox] = useState<LightboxState | null>(null)
  const [amenSel, setAmenSel] = useState<string>(VR_INFOS[0]?.id ?? '')
  const [fpSel, setFpSel] = useState<string>(VR_FLOORPLANS[0]?.id ?? '')
  const panoRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<PannellumViewer | null>(null)
  const sceneRef = useRef<VrSceneId>('toan-canh')
  const zoomedInRef = useRef(false)

  const sceneLabel = t(SCENE_LABEL_KEYS[scene])

  /**
   * hfov đích TÍNH ĐỘNG từ vFov mặc định theo aspect thực tế của khung pano
   * lúc gọi (xem vrTourData.ts). Desktop 16:9 ≈ 100°, mobile dọc 9:16 ≈ 41,5°.
   */
  const targetHfov = () => {
    const root = panoRef.current
    if (!root) return 100
    const rect = root.getBoundingClientRect()
    if (!rect.width || !rect.height) return 100
    const hfov = vrHfovForAspect(VR_DEFAULT_VFOV, rect.width / rect.height)
    return Math.max(VR_MIN_HFOV, Math.min(VR_MAX_HFOV, hfov))
  }

  /**
   * Ép Pannellum vẽ lại một khung hình — khắc phục lỗi pano thành lưới xám.
   * NGUYÊN NHÂN (đọc pannellum.js + pannellum.css): nền của `.pnlm-container`
   * CHÍNH LÀ lưới xám (`#f4f4f4` + SVG grid repeat) — nó chỉ lộ ra khi canvas
   * WebGL không vẽ gì. Pannellum tạo context WebGL với preserveDrawingBuffer
   * mặc định false và DỪNG vòng rAF khi nhàn rỗi (không kéo/zoom/animation);
   * khi đó một lần repaint/composite (vd mở panel chi tiết sau khi bấm
   * hotspot → React re-render + đổi layout) có thể làm mất buffer đã vẽ mà
   * không có lần vẽ mới nào bù lại — pano ở nguyên lưới xám cho tới khi có
   * tương tác vẽ lại (kéo/zoom/chuyển cảnh — đúng như quan sát "phải chuyển
   * cảnh mới khôi phục", "5 giây vẫn chưa tải lại"). Không có code nào trong
   * Vr360Player hay Pannellum load lại pano khi bấm hotspot thông tin
   * (clickHandlerFunc chỉ gọi setPanel; Pannellum không có đường click →
   * loadScene nào cho hotspot info), nên đây không phải lỗi tải ảnh.
   * Sửa: sau mỗi lần panel/Lightbox đóng-mở (đổi layout quanh pano) ép vẽ
   * lại một khung (setUpdate(true) khởi động lại vòng render + gọi trực
   * tiếp renderer.render), và vẽ lại khi WebGL context được khôi phục.
   */
  const forceRender = () => {
    const v = viewerRef.current
    if (!v) return
    try {
      v.setUpdate(true)
    } catch {
      /* Pannellum chưa sẵn — bỏ qua */
    }
    try {
      const renderer = v.getRenderer?.()
      renderer?.render(
        (v.getPitch() * Math.PI) / 180,
        (v.getYaw() * Math.PI) / 180,
        (v.getHfov() * Math.PI) / 180,
        { roll: 0 },
      )
    } catch {
      /* bỏ qua */
    }
  }

  // Sau mỗi lần panel / Lightbox đóng-mở (layout quanh pano đổi) ép vẽ lại.
  useEffect(() => {
    if (loaded) forceRender()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel, lightbox, loaded])

  /** Tạo trình xem Pannellum khi khách bấm xem (click-to-load). */
  useEffect(() => {
    if (!loaded) return
    let cancelled = false
    let viewer: PannellumViewer | null = null
    let bandRaf = 0
    const cleanups: Array<() => void> = []
    const safety = window.setTimeout(() => setTourReady(true), 9000)

    const isCoarsePointer = () =>
      window.matchMedia('(hover: none)').matches ||
      window.matchMedia('(pointer: coarse)').matches

    /** Ghi lại điểm chạm/xuống chuột để phân biệt "chạm" với "kéo xoay". */
    const armDragGuard = (el: HTMLElement) => {
      el.addEventListener('pointerdown', (e) => {
        el.dataset.px = String(e.clientX)
        el.dataset.py = String(e.clientY)
      })
    }
    /** Khoảng di chuyển từ lúc xuống chuột tới lúc nhả (px); > 8px = đang kéo. */
    const dragDist = (el: HTMLElement, e: MouseEvent): number => {
      const px = Number(el.dataset.px ?? Number.NaN)
      const py = Number(el.dataset.py ?? Number.NaN)
      if (Number.isNaN(px) || Number.isNaN(py)) return 0
      return Math.hypot(e.clientX - px, e.clientY - py)
    }

    const clearActiveHotspot = () => {
      panoRef.current
        ?.querySelectorAll('.vr-hs-active')
        .forEach((el) => el.classList.remove('vr-hs-active'))
    }

    const switchScene = (id: VrSceneId) => {
      const sc = VR_SCENES.find((s) => s.id === id)
      if (viewerRef.current && sc) {
        viewerRef.current.loadScene(id, sc.pitch, sc.yaw, targetHfov())
      }
    }

    /**
     * Hotspot thông tin kiểu thủy tinh mới: chấm + line + nhãn tên.
     * Pannellum gọi hàm này một lần khi tạo hotspot (createTooltipFunc).
     * Line + nhãn hiện qua CSS :hover / :focus-visible (desktop) và class
     * .vr-hs-active do click chạm gắn (mobile) — xem index.css.
     */
    const buildInfoHotspot = (div: HTMLElement, args: unknown) => {
      const { title, hotspot } = args as { title: string; hotspot: VrHotspot }
      div.setAttribute('role', 'button')
      div.tabIndex = 0
      div.setAttribute('aria-label', title)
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
      armDragGuard(div)
      div.addEventListener('focus', () => div.classList.add('vr-hs-active'))
      div.addEventListener('blur', () => div.classList.remove('vr-hs-active'))
      div.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          setPanel({ kind: 'info', hotspot })
        }
      })
    }

    /**
     * Nút chuyển cảnh kiểu thủy tinh mới (ý tưởng ht_node_a của gốc):
     * vòng tròn chứa ảnh preview cảnh đích + tên cảnh bên dưới.
     * Pannellum đã gán sẵn div.onclick / div.ontouchend để chuyển cảnh —
     * bọc lại để bỏ qua cú bấm sau khi kéo xoay (tránh chuyển cảnh nhầm).
     * LƯU Ý: Pannellum ghi đè transform của div mỗi frame (Ca()) nên
     * scale mobile 0.8 đặt ở .vr-scene-inner (phần tử con), không đặt ở div.
     */
    const buildSceneHotspot = (div: HTMLElement, args: unknown) => {
      const { title, sceneId, preview } = args as {
        title: string
        sceneId: VrSceneId
        preview: string
      }
      div.setAttribute('role', 'button')
      div.tabIndex = 0
      div.setAttribute('aria-label', `Chuyển sang cảnh ${title}`)
      const inner = document.createElement('span')
      inner.className = 'vr-scene-inner'
      const imgEl = document.createElement('img')
      imgEl.className = 'vr-scene-preview'
      imgEl.src = vrFile(preview)
      imgEl.alt = ''
      imgEl.draggable = false
      imgEl.decoding = 'async'
      const name = document.createElement('span')
      name.className = 'vr-scene-name'
      name.textContent = title
      inner.append(imgEl, name)
      div.appendChild(inner)
      armDragGuard(div)
      const origClick = div.onclick
      const origTouch = (div as HTMLElement & { ontouchend: ((e: Event) => unknown) | null }).ontouchend
      const guard = (orig: ((e: Event) => unknown) | null) => (e: Event) => {
        if (dragDist(div, e as MouseEvent) > 8) {
          e.preventDefault()
          e.stopPropagation()
          return false
        }
        return orig?.call(div, e)
      }
      div.onclick = guard(origClick) as (this: GlobalEventHandlers, e: MouseEvent) => unknown
      ;(div as HTMLElement & { ontouchend: ((e: Event) => unknown) | null }).ontouchend =
        guard(origTouch)
      div.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          switchScene(sceneId)
        }
      })
    }

    /**
     * Icon tiện ích (lớp customHotspots node9): vòng tròn số thứ tự, bấm mở
     * ảnh ở chế độ full qua Lightbox (1 ảnh, hoặc 8 ảnh với 2 cụm tháp).
     */
    const buildAmenHotspot = (div: HTMLElement, args: unknown) => {
      const { icon } = args as { icon: VrAmenityIcon }
      div.setAttribute('role', 'button')
      div.tabIndex = 0
      div.setAttribute('aria-label', icon.title)
      div.style.setProperty('--amen-size', `${icon.size}px`)
      const badge = document.createElement('span')
      badge.className = 'vr-amen-badge'
      badge.textContent = icon.num
      div.appendChild(badge)
      armDragGuard(div)
      const open = () =>
        setLightbox({
          images: icon.images.map((src) => ({ src, title: icon.title })),
          start: 0,
        })
      div.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          open()
        }
      })
    }

    loadPannellum()
      .then((pannellum) => {
        if (cancelled || !panoRef.current) return
        const start = VR_SCENES.find((s) => s.id === sceneRef.current) ?? VR_SCENES[0]
        // Mở đầu zoom nhẹ từ góc rộng vào góc đích (theo aspect khung).
        const startHfov = Math.min(VR_MAX_HFOV, targetHfov() * 1.2)
        const scenes: Record<string, unknown> = {}
        for (const s of VR_SCENES) {
          const hotSpots: Record<string, unknown>[] = s.hotspots.map((h) =>
            h.scene
              ? {
                  pitch: h.pitch,
                  yaw: h.yaw,
                  type: 'scene',
                  sceneId: h.scene,
                  cssClass: 'vr-hs-scene',
                  createTooltipFunc: buildSceneHotspot,
                  createTooltipArgs: {
                    title: h.title,
                    sceneId: h.scene,
                    preview: VR_SCENE_PREVIEW[h.scene],
                  },
                }
              : {
                  pitch: h.pitch,
                  yaw: h.yaw,
                  type: 'info',
                  cssClass: 'vr-hs',
                  createTooltipFunc: buildInfoHotspot,
                  createTooltipArgs: { title: h.title, hotspot: h },
                  clickHandlerFunc: (e: unknown, args: unknown) => {
                    const hs = (args as { hotspot: VrHotspot }).hotspot
                    const ev = e as MouseEvent
                    const el = (ev.target as HTMLElement | null)?.closest?.(
                      '.vr-hs',
                    ) as HTMLElement | null
                    // Bỏ qua click sau khi kéo xoay — tránh mở panel nhầm.
                    if (el && dragDist(el, ev) > 8) return
                    // Mobile: chạm 1 hiện nhãn, chạm 2 mở panel.
                    if (el && isCoarsePointer() && !el.classList.contains('vr-hs-active')) {
                      clearActiveHotspot()
                      el.classList.add('vr-hs-active')
                      return
                    }
                    if (el) el.classList.remove('vr-hs-active')
                    setPanel({ kind: 'info', hotspot: hs })
                  },
                  clickHandlerArgs: { hotspot: h },
                },
          )
          // Lớp icon tiện ích chỉ có ở cảnh Tiện Ích (node9).
          if (s.id === 'tien-ich') {
            for (const icon of VR_AMENITY_ICONS) {
              hotSpots.push({
                pitch: icon.tilt,
                yaw: icon.pan,
                type: 'info',
                cssClass: 'vr-hs-amen',
                createTooltipFunc: buildAmenHotspot,
                createTooltipArgs: { icon },
                clickHandlerFunc: (e: unknown, args: unknown) => {
                  const ic = (args as { icon: VrAmenityIcon }).icon
                  const ev = e as MouseEvent
                  const el = (ev.target as HTMLElement | null)?.closest?.(
                    '.vr-hs-amen',
                  ) as HTMLElement | null
                  if (el && dragDist(el, ev) > 8) return
                  setLightbox({
                    images: ic.images.map((src) => ({ src, title: ic.title })),
                    start: 0,
                  })
                },
                clickHandlerArgs: { icon },
              })
            }
          }
          scenes[s.id] = {
            title: s.label,
            type: 'equirectangular',
            panorama: vrFile(s.panorama),
            hfov: startHfov,
            pitch: s.pitch,
            yaw: s.yaw,
            hotSpots,
          }
        }
        viewer = pannellum.viewer(panoRef.current, {
          default: {
            firstScene: start.id,
            sceneFadeDuration: 800,
            autoLoad: true,
            showControls: false,
            autoRotate: false,
            minHfov: VR_MIN_HFOV,
            maxHfov: VR_MAX_HFOV,
            mouseZoom: true,
            draggable: true,
            disableKeyboardCtrl: false,
          },
          scenes,
        })
        viewerRef.current = viewer
        viewer.on('load', () => {
          setTourReady(true)
          // Hiệu ứng mở đầu: zoom nhẹ từ góc rộng vào góc đích.
          if (!zoomedInRef.current) {
            zoomedInRef.current = true
            const sc = VR_SCENES.find((x) => x.id === sceneRef.current) ?? VR_SCENES[0]
            viewer?.lookAt(sc.pitch, sc.yaw, targetHfov(), true)
          }
        })
        viewer.on('scenechange', (id?: string) => {
          if (id && id !== sceneRef.current) {
            sceneRef.current = id as VrSceneId
            setScene(id as VrSceneId)
            // Chuyển cảnh thì đóng panel chi tiết và ẩn nhãn đang mở.
            setPanel(null)
            clearActiveHotspot()
          }
        })
        // Chạm ra ngoài hotspot thông tin thì ẩn nhãn đang mở.
        const onPanoPointerDown = (e: PointerEvent) => {
          const t = e.target as HTMLElement | null
          if (!t?.closest?.('.vr-hs')) clearActiveHotspot()
        }
        panoRef.current.addEventListener('pointerdown', onPanoPointerDown)
        cleanups.push(() =>
          panoRef.current?.removeEventListener('pointerdown', onPanoPointerDown),
        )
        // Mất / khôi phục WebGL context thì vẽ lại (chống lưới xám).
        const canvas = panoRef.current.querySelector('canvas')
        const onCtxLost = (e: Event) => e.preventDefault()
        const onCtxRestored = () => forceRender()
        canvas?.addEventListener('webglcontextlost', onCtxLost)
        canvas?.addEventListener('webglcontextrestored', onCtxRestored)
        cleanups.push(() => {
          canvas?.removeEventListener('webglcontextlost', onCtxLost)
          canvas?.removeEventListener('webglcontextrestored', onCtxRestored)
        })
        // Hiện chấm + kẹp nhãn theo vị trí trên màn hình mỗi frame.
        // Chấm hiện khi hotspot còn trong khung nhìn (đã bỏ cổng pxp 30–70
        // cũ — ở Tiện Ích/Mặt Bằng mở đầu có 0 hotspot trong dải); nhãn
        // KHÔNG theo vòng này nữa (nhãn theo hover/chạm, xem CSS + click).
        // Kẹp nhãn: chấm gần mép trên → lật line + nhãn xuống dưới chấm;
        // gần mép trái/phải → nhãn trượt vào trong khung, không bị cắt.
        let lastYaw = Number.NaN
        let lastPitch = Number.NaN
        let lastHfov = Number.NaN
        let lastW = 0
        let lastH = 0
        const tickBand = () => {
          bandRaf = requestAnimationFrame(tickBand)
          const root = panoRef.current
          const v = viewerRef.current
          if (!root || !v) return
          const yaw = v.getYaw()
          const pitch = v.getPitch()
          const hfov = v.getHfov()
          const rect = root.getBoundingClientRect()
          if (
            yaw === lastYaw &&
            pitch === lastPitch &&
            hfov === lastHfov &&
            rect.width === lastW &&
            rect.height === lastH
          )
            return
          lastYaw = yaw
          lastPitch = pitch
          lastHfov = hfov
          lastW = rect.width
          lastH = rect.height
          if (!rect.width) return
          root.querySelectorAll<HTMLElement>('.vr-hs').forEach((el) => {
            const r = el.getBoundingClientRect()
            const pxp = ((r.left + r.width / 2 - rect.left) / rect.width) * 100
            const inView = el.style.visibility !== 'hidden' && pxp > -2 && pxp < 102
            const dotY = r.top + r.height / 2 - rect.top
            const flip = dotY < 150
            const edge = pxp < 14 ? 'l' : pxp > 86 ? 'r' : ''
            const key = `${inView ? 1 : 0}|${flip ? 1 : 0}|${edge}`
            if (el.dataset.vrBand !== key) {
              el.dataset.vrBand = key
              el.classList.toggle('vr-hs-in', inView)
              el.classList.toggle('vr-hs-flip', flip)
              el.classList.toggle('vr-hs-edge-l', edge === 'l')
              el.classList.toggle('vr-hs-edge-r', edge === 'r')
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
      cleanups.forEach((fn) => fn())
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
      viewerRef.current.loadScene(id, sc.pitch, sc.yaw, targetHfov())
    } else if (!loaded) {
      setLoaded(true)
    }
  }

  const closeTour = () => {
    zoomedInRef.current = false
    setLoaded(false)
    setTourReady(false)
    setPanel(null)
    setLightbox(null)
    setLoadError(false)
  }

  const zoomBy = (delta: number) => {
    const v = viewerRef.current
    if (!v) return
    v.setHfov(Math.max(VR_MIN_HFOV, Math.min(VR_MAX_HFOV, v.getHfov() + delta)), true)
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
    <>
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
      {lightbox ? (
        <Lightbox
          images={lightbox.images}
          start={lightbox.start}
          onClose={() => setLightbox(null)}
        />
      ) : null}
    </>
  )
}
