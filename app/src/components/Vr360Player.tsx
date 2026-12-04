import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useUi } from '../context/UiContext'
import { vrFile } from '../lib/assets'
import {
  VR_AMENITY_CLUSTERS,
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
  isVrPlaceholderImage,
  vrAmenityClusterOf,
  vrHfovForAspect,
  type VrAmenityIcon,
  type VrHotspot,
  type VrSceneId,
} from '../lib/vrTourData'
import Lightbox from './Lightbox'
import VrImagePlaceholder from './VrPlaceholder'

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
 * - CỤM ICON TIỆN ÍCH (sửa 2026-12-03): 3 cụm Huy chỉ ra (giữa
 *   21/23/24/25/26/27/28/29/43, phải 1/2/3–10, trái 37/44) cách nhau
 *   chỉ 1,5°–4,5° trên mặt cầu nên ở góc mở đầu chúng đè nhau (bản gốc
 *   cũng vậy — gốc không gom cụm). Mỗi cụm gom thành 1 badge hiện số
 *   lượng ở trọng tâm; bấm badge MỞ RỘNG tại chỗ (hiện đủ icon thành
 *   viên ở đúng vị trí gốc, bấm lại / pill "Thu gọn" để thu gọn); mặc
 *   định thu gọn nên ảnh mở đầu sạch. Icon thành viên ẩn khỏi pano khi
 *   thu gọn (class vr-amen-hidden, gắn/xóa bởi vòng tickBand theo từng
 *   cụm), dữ liệu 31 icon giữ nguyên — mọi icon vẫn bấm được (kể cả 4
 *   icon placeholder 25/28/32/38 vẫn mở được Lightbox khi đã mở rộng).
 *   Xem VR_AMENITY_CLUSTERS trong vrTourData.ts.
 * - NÚT CHUYỂN CẢNH CÓ ẢNH PREVIEW (sửa phòng thủ 2026-12-03): kiểm tra
 *   tĩnh không tìm ra nguyên nhân (class/CSS/URL đều đúng, ảnh trả 200)
 *   nên thêm min-width/min-height + nền teal dự phòng cho img preview và
 *   onerror fallback sang vr/pano/cover.webp — ảnh lỗi cũng không bao giờ
 *   thành vệt trắng mỏng nữa. Nếu trên trình duyệt thật vẫn không hiện
 *   thì kiểm tra bằng DevTools (xem báo cáo đợt này).
 * - LƯỚI XÁM KHI CHUYỂN CẢNH (sửa 2026-12-03): forceRender() giờ gọi cả
 *   ở sự kiện scenechange và ~900ms sau đó (sau fade 800ms), thêm
 *   ResizeObserver trên khung pano, nền dự phòng tối #06201C cho
 *   .pnlm-container (thay lưới xám #f4f4f4 mặc định của Pannellum).
 * - PLACEHOLDER (sửa 2026-12-03): 5 mục dùng file khung đen
 *   anh-minh-hoa.webp (25/28/32/38 + mục chung) giờ hiện placeholder
 *   thiết kế gradient teal (VrImagePlaceholder) ở cả panel gallery,
 *   thumbnail, Lightbox và panel Thông tin dự án.
 * - 2 NÚT "Tiện ích" / "Mặt bằng" ở thanh điều khiển KHÔNG XÓA trong đợt
 *   này (chờ Huy xác nhận): chúng mở panel gallery / panel mặt bằng,
 *   KHÔNG phải chuyển cảnh — xóa sẽ làm gallery mất lối mở duy nhất và
 *   mặt bằng mất hẳn lối vào.
 * - FULLSCREEN: wiring đã kiểm tra đúng (openFullscreen →
 *   viewer.toggleFullscreen); KHÔNG đổi code — khả năng cao trình duyệt
 *   kiểm thử chặn Fullscreen API, cần kiểm chứng trên trình duyệt thật.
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
  // Khóa ép tạo lại viewer (tăng khi tự thử lại sau lỗi WebGL lần đầu).
  const [tourKey, setTourKey] = useState(0)
  const [panel, setPanel] = useState<PanelState | null>(null)
  const [lightbox, setLightbox] = useState<LightboxState | null>(null)
  const [amenSel, setAmenSel] = useState<string>(VR_INFOS[0]?.id ?? '')
  const [fpSel, setFpSel] = useState<string>(VR_FLOORPLANS[0]?.id ?? '')
  const panoRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<PannellumViewer | null>(null)
  const sceneRef = useRef<VrSceneId>('toan-canh')
  const zoomedInRef = useRef(false)
  // Số lần đã tự thử lại sau lỗi WebGL trong lượt mở tour này
  // (0 = chưa thử; reset khi bấm cover mở tour).
  const webglRetryRef = useRef(0)
  // Các cụm icon tiện ích đang mở rộng (id cụm — xem VR_AMENITY_CLUSTERS).
  const amenClusterOpenRef = useRef<Set<string>>(new Set())
  // Độ dời giãn (spread) đã gắn lần cuối cho từng icon tiện ích
  // (key: div hotspot; tránh set lại CSS var mỗi frame gây giật).
  const amenSpreadRef = useRef(new Map<HTMLElement, string>())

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
    let sceneTimer = 0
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
      // SỬA PHÒNG THỦ 2026-12-03 (báo cáo nghiên cứu §6): kiểm tra tĩnh
      // không tìm ra nguyên nhân nút preview chỉ hiện vệt trắng mỏng —
      // class (pnlm-hotspot-base + vr-hs-scene), CSS (.vr-scene-preview
      // 48px tròn), URL (vr/pano/*.webp trả 200) đều đúng. Vệt trắng khớp
      // với khung <img> bị co chiều ngang về ~0 (chỉ còn viền trắng 2px
      // hai bên + box-shadow quầng teal). Ép kích thước tối thiểu + nền
      // teal dự phòng bằng cả inline style lẫn CSS để ảnh lỗi cũng hiện
      // vòng teal 48px, không bao giờ thành vệt trắng; lỗi tải thì đổi
      // sang vr/pano/cover.webp (file đã có trong repo, nút cover cũng
      // dùng). Nếu trên trình duyệt thật vẫn không hiện: kiểm tra DevTools
      // (computed width/height của img, naturalWidth, Network) — xem báo
      // cáo đợt này.
      imgEl.style.minWidth = '48px'
      imgEl.style.minHeight = '48px'
      imgEl.style.display = 'block'
      imgEl.style.background = 'linear-gradient(135deg,#14B8A6,#0F766E)'
      imgEl.onerror = () => {
        if (imgEl.dataset.fbk !== '1') {
          imgEl.dataset.fbk = '1'
          imgEl.src = vrFile('pano/cover.webp')
        }
      }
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
     * Icon thuộc một cụm VR_AMENITY_CLUSTERS thì ẩn khỏi pano
     * (class vr-amen-hidden + data-cluster — xem ghi chú cụm ở đầu file):
     * chúng chỉ cách nhau 1,5°–4,5° nên hiện đủ sẽ đè nhau; thay vào đó
     * 1 badge cụm ở trọng tâm, bấm để mở rộng tại chỗ.
     */
    const buildAmenHotspot = (div: HTMLElement, args: unknown) => {
      const { icon } = args as { icon: VrAmenityIcon }
      div.setAttribute('role', 'button')
      div.tabIndex = 0
      div.setAttribute('aria-label', icon.title)
      div.style.setProperty('--amen-size', `${icon.size}px`)
      const cluster = vrAmenityClusterOf(icon.hsId)
      if (cluster) {
        div.classList.add('vr-amen-member', 'vr-amen-hidden')
        div.dataset.cluster = cluster.id
      }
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

    /**
     * Badge cụm icon tiện ích (VR_AMENITY_CLUSTERS): 1 vòng tròn gradient
     * teal hiện số lượng + tooltip "N tiện ích gần nhau — bấm để xem".
     * Bấm (chuột / chạm / Enter / Space) đổi trạng thái mở rộng/thu gọn
     * của đúng cụm đó (amenClusterOpenRef; vòng tickBand gắn/xóa class
     * vr-amen-hidden cho icon thành viên và class vr-cluster-open cho
     * chính badge này). Khi mở rộng, vòng tròn số ẩn đi, hiện pill
     * "Thu gọn ✕" phía trên (bấm pill cũng thu gọn — click nổi bọt lên
     * div hotspot).
     */
    const toggleAmenCluster = (id: string) => {
      const open = amenClusterOpenRef.current
      if (open.has(id)) open.delete(id)
      else open.add(id)
    }
    const buildAmenClusterHotspot = (div: HTMLElement, args: unknown) => {
      const { id, count } = args as { id: string; count: number }
      div.setAttribute('role', 'button')
      div.tabIndex = 0
      div.dataset.cluster = id
      div.setAttribute(
        'aria-label',
        `Nhóm ${count} tiện ích gần nhau — bấm để mở rộng hoặc thu gọn`,
      )
      const badge = document.createElement('span')
      badge.className = 'vr-cluster-badge'
      badge.textContent = String(count)
      const tip = document.createElement('span')
      tip.className = 'vr-cluster-tip'
      tip.textContent = `${count} tiện ích gần nhau — bấm để xem`
      const collapse = document.createElement('span')
      collapse.className = 'vr-cluster-collapse'
      collapse.textContent = 'Thu gọn ✕'
      div.append(badge, tip, collapse)
      armDragGuard(div)
      div.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          toggleAmenCluster(id)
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
            // Badge gom cụm icon quá gần nhau (VR_AMENITY_CLUSTERS) —
            // mỗi cụm 1 badge ở trọng tâm; bấm để mở rộng / thu gọn.
            for (const cluster of VR_AMENITY_CLUSTERS) {
              hotSpots.push({
                pitch: cluster.tilt,
                yaw: cluster.pan,
                type: 'info',
                cssClass: 'vr-hs-amen-cluster',
                createTooltipFunc: buildAmenClusterHotspot,
                createTooltipArgs: { id: cluster.id, count: cluster.members.length },
                clickHandlerFunc: (e: unknown, args: unknown) => {
                  const ev = e as MouseEvent
                  const el = (ev.target as HTMLElement | null)?.closest?.(
                    '.vr-hs-amen-cluster',
                  ) as HTMLElement | null
                  // Bỏ qua click sau khi kéo xoay — tránh mở rộng nhầm.
                  if (el && dragDist(el, ev) > 8) return
                  toggleAmenCluster((args as { id: string }).id)
                },
                clickHandlerArgs: { id: cluster.id },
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
            // Thu gọn mọi cụm icon tiện ích khi rời cảnh (mở lại thì sạch).
            amenClusterOpenRef.current.clear()
            amenSpreadRef.current.clear()
            // CHỐNG LƯỚI XÁM (báo cáo nghiên cứu §8): Pannellum dừng vòng
            // rAF khi nhàn rỗi + preserveDrawingBuffer:false nên buffer có
            // thể trống trong lúc fade 800ms / sau khi texture cảnh mới tải
            // xong. Ép vẽ lại ngay khi chuyển cảnh và một lần nữa ~900ms
            // sau (sau khi fade xong).
            forceRender()
            window.clearTimeout(sceneTimer)
            sceneTimer = window.setTimeout(() => forceRender(), 900)
          }
        })
        // LỖI TẢI LẦN ĐẦU (2026-12-03): lần mở tour đầu tiên pano có thể
        // báo "Your browser does not have the necessary WebGL support..."
        // rồi kẹt — lỗi khởi tạo WebGL thoáng qua, không phải máy không
        // hỗ trợ (tour gốc chạy cùng trình duyệt; bấm nút chọn cảnh thì
        // chạy ngay). Nguyên nhân (đọc pannellum.js): renderer throw
        // "no webgl" (getContext null) hoặc "webgl error" (getError != 0
        // sau setup shader) trong C.init lần đầu; cơ chế cũ tạo lại
        // viewer mới (tourKey) ngay lập tức nên gặp lại cùng trạng thái
        // GPU chưa sẵn — vì vậy lần này thử lại theo đúng cách khắc phục
        // đã kiểm chứng: nạp lại cảnh hiện tại trên viewer ĐANG CÓ
        // (loadScene, như khi người dùng bấm nút chọn cảnh). Nếu vẫn lỗi
        // thì mới tạo lại viewer (tourKey) sau một nhịp chờ; hết 2 lần
        // thì thôi, hiện lỗi để người dùng bấm chọn cảnh.
        viewer.on('error', (msg?: unknown) => {
          const text = String(msg ?? '')
          if (!/webgl/i.test(text)) {
            setLoadError(true)
            return
          }
          const attempt = webglRetryRef.current
          if (attempt === 0) {
            webglRetryRef.current = 1
            zoomedInRef.current = false
            setTourReady(false)
            setLoadError(false)
            const v = viewer
            const sc = VR_SCENES.find((x) => x.id === sceneRef.current) ?? VR_SCENES[0]
            window.setTimeout(() => {
              if (cancelled || viewerRef.current !== v) return
              try {
                v.loadScene(sc.id, sc.pitch, sc.yaw, targetHfov())
              } catch {
                setTourKey((k) => k + 1)
              }
            }, 400)
          } else if (attempt === 1) {
            webglRetryRef.current = 2
            zoomedInRef.current = false
            setTourReady(false)
            setLoadError(false)
            window.setTimeout(() => {
              if (!cancelled) setTourKey((k) => k + 1)
            }, 500)
          } else {
            setLoadError(true)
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
        // Khung pano đổi kích thước (xoay màn hình, đổi cửa sổ) thì ép vẽ
        // lại — Pannellum chỉ resize theo cửa sổ, không theo container
        // (đổi layout khi panel đóng lúc scenechange cũng đổi khung).
        const ro =
          'ResizeObserver' in window
            ? new ResizeObserver(() => forceRender())
            : null
        if (ro && panoRef.current) ro.observe(panoRef.current)
        cleanups.push(() => ro?.disconnect())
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
        let lastClusterSig = ''
        // Sau khi cụm mở/thu gọn hoặc cảnh mới nạp hotspot, badge/pill
        // chuyển động (transition 0.25s) nên rect chướng ngại còn đổi —
        // ép tính lại giãn trong 700ms để khỏi kẹt với rect cũ.
        let spreadSettleUntil = 0
        // Số hotspot trong pano — đổi khi chuyển cảnh (hotspot cảnh mới
        // chỉ được tạo SAU khi ảnh pano tải xong, lúc góc nhìn đã yên;
        // nếu không theo dõi thì vòng này không tính lại spread/off-frame
        // cho icon cảnh mới vì yaw/pitch/hfov không đổi nữa).
        let lastHsCount = -1
        const tickBand = () => {
          bandRaf = requestAnimationFrame(tickBand)
          const root = panoRef.current
          const v = viewerRef.current
          if (!root || !v) return
          const yaw = v.getYaw()
          const pitch = v.getPitch()
          const hfov = v.getHfov()
          const rect = root.getBoundingClientRect()
          const clusterSig = [...amenClusterOpenRef.current].sort().join(',')
          const hsCount = root.querySelectorAll('.pnlm-hotspot-base').length
          if (clusterSig !== lastClusterSig || hsCount !== lastHsCount)
            spreadSettleUntil = Date.now() + 700
          if (
            yaw === lastYaw &&
            pitch === lastPitch &&
            hfov === lastHfov &&
            rect.width === lastW &&
            rect.height === lastH &&
            clusterSig === lastClusterSig &&
            hsCount === lastHsCount &&
            Date.now() >= spreadSettleUntil
          )
            return
          lastYaw = yaw
          lastPitch = pitch
          lastHfov = hfov
          lastW = rect.width
          lastH = rect.height
          lastClusterSig = clusterSig
          lastHsCount = hsCount
          if (!rect.width) return
          // Mép ảnh equirect trên màn hình (dải nền tối ngoài ảnh khi
          // zoom-out + nghiêng hết cỡ): cực Nam (pitch −90) / cực Bắc
          // (pitch +90) chiếu lên màn hình; hotspot nào bị mép này cắt qua
          // (một phần nằm ngoài ảnh) thì ẩn hẳn thay vì nửa nổi trên dải
          // tối — lỗi icon 42 "Cổng Nam": tâm nằm trên mép ảnh nên logic
          // ẩn cũ (tâm >12px ngoài khung) không ẩn được. y_cực = cy ±
          // tan(|pitch ± 90°|)/tan(vfov/2)·(H/2); cực chỉ vào khung khi
          // nhìn về phía nó (pitch<0 → cực Nam, pitch>0 → cực Bắc),
          // còn lại ảnh lấp đầy khung nên mép = mép khung.
          const vfov = 2 * Math.atan(Math.tan((hfov * Math.PI) / 360) / (rect.width / rect.height))
          const vHalf = Math.tan(vfov / 2)
          const cy0 = rect.top + rect.height / 2
          let imgBottom = rect.bottom + 1
          let imgTop = rect.top - 1
          if (pitch < 0) imgBottom = cy0 + (Math.tan((pitch + 90) * Math.PI / 180) / vHalf) * (rect.height / 2)
          if (pitch > 0) imgTop = cy0 - (Math.tan((90 - pitch) * Math.PI / 180) / vHalf) * (rect.height / 2)
          // Cụm icon tiện ích (theo từng cụm): mở rộng thì hiện đủ icon
          // thành viên ở đúng vị trí gốc + đổi badge thành pill "Thu gọn";
          // thu gọn thì ẩn icon thành viên, chỉ hiện badge số lượng.
          for (const c of VR_AMENITY_CLUSTERS) {
            const open = amenClusterOpenRef.current.has(c.id)
            root
              .querySelectorAll<HTMLElement>(`.vr-amen-member[data-cluster="${c.id}"]`)
              .forEach((el) => {
                el.classList.toggle('vr-amen-hidden', !open)
              })
            root
              .querySelectorAll<HTMLElement>(`.vr-hs-amen-cluster[data-cluster="${c.id}"]`)
              .forEach((el) => {
                el.classList.toggle('vr-cluster-open', open)
              })
          }
          // GIÃN ICON TIỆN ÍCH + ẨN ICON NGOÀI KHUNG (sửa 2026-12-03,
          // làm lại — bản cũ còn chồng vì 3 lỗi):
          // (a) Vòng chuyển cảnh (.vr-scene-preview, 48px) và badge cụm
          //     đang đóng (.vr-cluster-badge) KHÔNG nằm trong chướng ngại
          //     nên icon 35 vẫn đè vòng "Mặt Bằng", badge "3" vẫn đè
          //     icon "30" — giờ cả hai đều là chướng ngại cố định.
          // (b) Lượt tránh chướng ngại chạy 1 lần SAU 3 lượt giãn nhau,
          //     rồi độ dời bị cắt (cap 28/60px) — đẩy tránh chướng ngại
          //     xong lại đè lên icon khác (vd 33 bị đẩy xuống đè 34),
          //     cap cắt xong vẫn chồng. Giờ giãn nhau + tránh chướng
          //     ngại XEN KẼ nhau, lặp tới khi hết chồng (tối đa 10 lượt),
          //     và KHÔNG cắt độ dời (chỉ có chặn an toàn 120px hầu như
          //     không bao giờ chạm tới) — giãn chỉ dời đúng mức cần để
          //     hết chồng nên icon vẫn gần vị trí gốc.
          // - Chỉ dời trên màn hình (CSS var --spread-x/y trên badge),
          //   KHÔNG đổi tọa độ pan/tilt gốc. Thành viên cụm mở còn bị
          //   đẩy ra khỏi tâm cụm (tối thiểu 56px).
          // - Icon bị pano đẩy ra ngoài khung nhìn thì ẩn hẳn
          //   (vr-amen-off) thay vì nổi lơ lửng; vòng chuyển cảnh rơi
          //   ngoài khung cũng ẩn (vr-scene-off) — xem cuối vòng tick.
          const amenEls = Array.from(root.querySelectorAll<HTMLElement>('.vr-hs-amen'))
          const clusterEls = Array.from(root.querySelectorAll<HTMLElement>('.vr-hs-amen-cluster'))
          const clusterCenter = new Map<string, { x: number; y: number }>()
          for (const ce of clusterEls) {
            const r = ce.getBoundingClientRect()
            clusterCenter.set(ce.dataset.cluster ?? '', {
              x: r.left + r.width / 2,
              y: r.top + r.height / 2,
            })
          }
          const obstacles: { x: number; y: number; hw: number; hh: number }[] = []
          // Vòng chuyển cảnh: cả ảnh preview tròn lẫn nhãn tên đều là
          // chướng ngại (trước đây chỉ có nhãn nên icon vẫn đè vòng).
          // Ảnh preview dùng biên +10 (vòng nở 140px khi hover nên giữ
          // icon cách vòng lúc nghỉ xa hơn; click khi vòng nở đè lên icon
          // đã có z-index 11 của icon lo — sửa lỗi icon 2 bị vòng chặn).
          root.querySelectorAll<HTMLElement>('.vr-scene-preview').forEach((el) => {
            const r = el.getBoundingClientRect()
            if (r.width)
              obstacles.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, hw: r.width / 2 + 10, hh: r.height / 2 + 10 })
          })
          root.querySelectorAll<HTMLElement>('.vr-scene-name').forEach((el) => {
            const r = el.getBoundingClientRect()
            if (r.width)
              obstacles.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, hw: r.width / 2 + 4, hh: r.height / 2 + 4 })
          })
          // Badge cụm đang ĐÓNG là chướng ngại (icon lẻ không được đè lên
          // badge "3"/"2"); khi cụm MỞ thì badge ẩn (opacity 0) nên không
          // tính — lúc đó pill "Thu gọn" làm chướng ngại thay.
          root.querySelectorAll<HTMLElement>('.vr-hs-amen-cluster').forEach((ce) => {
            if (amenClusterOpenRef.current.has(ce.dataset.cluster ?? '')) return
            const badge = ce.querySelector<HTMLElement>('.vr-cluster-badge')
            if (!badge) return
            const r = badge.getBoundingClientRect()
            if (r.width)
              obstacles.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, hw: r.width / 2 + 4, hh: r.height / 2 + 4 })
          })
          root.querySelectorAll<HTMLElement>('.vr-cluster-collapse').forEach((el) => {
            if (getComputedStyle(el).display === 'none') return
            const r = el.getBoundingClientRect()
            if (r.width)
              obstacles.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, hw: r.width / 2 + 4, hh: r.height / 2 + 4 })
          })
          type AmenBox = { el: HTMLElement; cx: number; cy: number; hw: number; hh: number; ox: number; oy: number; memberOf: string }
          const boxes: AmenBox[] = []
          for (const el of amenEls) {
            if (el.classList.contains('vr-amen-hidden')) continue
            const r = el.getBoundingClientRect()
            const cx = r.left + r.width / 2
            const cy = r.top + r.height / 2
            const off =
              cx < rect.left - 12 || cx > rect.right + 12 || cy < rect.top - 12 || cy > rect.bottom + 12 ||
              r.bottom > imgBottom || r.top < imgTop
            el.classList.toggle('vr-amen-off', off)
            if (off) {
              if (amenSpreadRef.current.get(el)) {
                amenSpreadRef.current.delete(el)
                el.style.removeProperty('--spread-x')
                el.style.removeProperty('--spread-y')
              }
              continue
            }
            const badge = el.querySelector<HTMLElement>('.vr-amen-badge')
            const bw = badge ? badge.offsetWidth : 29
            const bh = badge ? badge.offsetHeight : 29
            boxes.push({ el, cx, cy, hw: bw / 2 + 2, hh: bh / 2 + 2, ox: 0, oy: 0, memberOf: el.dataset.cluster ?? '' })
          }
          for (const ce of clusterEls) {
            const r = ce.getBoundingClientRect()
            const cx = r.left + r.width / 2
            const cy = r.top + r.height / 2
            ce.classList.toggle(
              'vr-amen-off',
              cx < rect.left - 12 || cx > rect.right + 12 || cy < rect.top - 12 || cy > rect.bottom + 12,
            )
          }
          // 1) Thành viên cụm mở: đẩy ra khỏi tâm cụm (tối thiểu 56px),
          // giữ nguyên hướng từ tâm → vị trí gốc.
          for (const b of boxes) {
            if (!b.memberOf || !amenClusterOpenRef.current.has(b.memberOf)) continue
            const c = clusterCenter.get(b.memberOf)
            if (!c) continue
            let dx = b.cx - c.x
            let dy = b.cy - c.y
            let d = Math.hypot(dx, dy)
            if (d < 1) {
              // Gần như trùng tâm cụm (vd icon 25) — đẩy theo góc riêng
              // từ số thứ tự để khỏi đè lên nhau.
              const n = Number(b.el.querySelector('.vr-amen-badge')?.textContent ?? '0') || 0
              const a = ((n * 137.5) % 360) * (Math.PI / 180)
              dx = Math.cos(a)
              dy = Math.sin(a)
              d = 1
            }
            const minD = 56
            if (d < minD) {
              const push = minD - d
              b.ox += (dx / d) * push
              b.oy += (dy / d) * push
            }
          }
          // 2) Giãn nhau + tránh chướng ngại XEN KẼ, lặp tới khi hết chồng
          // (tối đa 10 lượt). Mỗi lượt: đẩy các cặp badge chồng nhau ra
          // theo trục chồng ít hơn, rồi đẩy từng badge ra khỏi chướng ngại
          // cố định (vòng chuyển cảnh, nhãn vòng, badge cụm đóng, pill
          // "Thu gọn"). Lặp xen kẽ để đẩy tránh chướng ngại không tạo ra
          // chồng mới — bản cũ làm 2 việc tách rời nên 33 bị đẩy xuống
          // đè 34, và cap 28px cắt xong vẫn chồng.
          const placed = boxes.map((b) => ({ ...b, px: b.cx + b.ox, py: b.cy + b.oy }))
          const boxOverlap = (
            px: number, py: number, hw: number, hh: number,
            qx: number, qy: number, qw: number, qh: number,
          ) => {
            const ox = hw + qw - Math.abs(px - qx)
            const oy = hh + qh - Math.abs(py - qy)
            return ox > 0 && oy > 0 ? { ox, oy } : null
          }
          for (let pass = 0; pass < 10; pass++) {
            let moved = false
            for (let i = 0; i < placed.length; i++) {
              for (let j = i + 1; j < placed.length; j++) {
                const a = placed[i]
                const c = placed[j]
                const o = boxOverlap(a.px, a.py, a.hw, a.hh, c.px, c.py, c.hw, c.hh)
                if (!o) continue
                moved = true
                if (o.ox < o.oy) {
                  const push = o.ox / 2 + 1
                  const dir = a.px < c.px ? -1 : 1
                  a.px += dir * push
                  c.px -= dir * push
                } else {
                  const push = o.oy / 2 + 1
                  const dir = a.py < c.py ? -1 : 1
                  a.py += dir * push
                  c.py -= dir * push
                }
              }
            }
            for (const p of placed) {
              for (const o of obstacles) {
                const ov = boxOverlap(p.px, p.py, p.hw, p.hh, o.x, o.y, o.hw, o.hh)
                if (!ov) continue
                moved = true
                if (ov.ox < ov.oy) {
                  p.px += (p.px < o.x ? -1 : 1) * (ov.ox + 2)
                } else {
                  p.py += (p.py < o.y ? -1 : 1) * (ov.oy + 2)
                }
              }
            }
            if (!moved) break
          }
          // 3) Ghi độ dời vào CSS var. KHÔNG cắt độ dời như bản cũ
          // (cap 28/60px là nguyên nhân chồng còn sót sau khi giãn);
          // vòng lặp trên chỉ dời đúng mức cần để hết chồng nên icon
          // vẫn gần vị trí gốc. Chặn an toàn 120px phòng trường hợp
          // bệnh lý (không bao giờ chạm tới ở bố cục hiện tại).
          for (const p of placed) {
            let ox = p.px - p.cx
            let oy = p.py - p.cy
            const m = Math.hypot(ox, oy)
            const cap = 120
            if (m > cap) {
              ox = (ox / m) * cap
              oy = (oy / m) * cap
            }
            const key = `${Math.round(ox * 2) / 2},${Math.round(oy * 2) / 2}`
            if (amenSpreadRef.current.get(p.el) !== key) {
              amenSpreadRef.current.set(p.el, key)
              p.el.style.setProperty('--spread-x', `${Math.round(ox * 2) / 2}px`)
              p.el.style.setProperty('--spread-y', `${Math.round(oy * 2) / 2}px`)
            }
          }
          root.querySelectorAll<HTMLElement>('.vr-hs').forEach((el) => {
            const r = el.getBoundingClientRect()
            const pxp = ((r.left + r.width / 2 - rect.left) / rect.width) * 100
            const dotY = r.top + r.height / 2 - rect.top
            // Chấm chỉ hiện khi còn trong khung nhìn cả ngang lẫn dọc
            // (zoom-out hết cỡ chấm rơi ngoài mép pano thì ẩn, khỏi nổi
            // lơ lửng trên dải nền tối — như icon tiện ích vr-amen-off).
            // Chấm 12px (r.top+6..r.top+18) bị mép ảnh cắt qua thì cũng ẩn.
            const dotCut = r.top + 18 > imgBottom || r.top + 6 < imgTop
            const inView =
              el.style.visibility !== 'hidden' && pxp > -2 && pxp < 102 && dotY > -12 && dotY < rect.height + 12 && !dotCut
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
          // Vòng chuyển cảnh rơi ngoài khung nhìn thì ẩn hẳn (không nhận
          // click) — trước đây chỉ icon tiện ích có vr-amen-off, vòng
          // chuyển cảnh không có nên vẫn nổi lơ lửng ngoài mép pano
          // (zoom-out hết cỡ / nghiêng xuống).
          root.querySelectorAll<HTMLElement>('.vr-hs-scene').forEach((el) => {
            const r = el.getBoundingClientRect()
            const cx = r.left + r.width / 2
            const cy = r.top + r.height / 2
            const off =
              cx < rect.left - 12 || cx > rect.right + 12 || cy < rect.top - 12 || cy > rect.bottom + 12 ||
              r.bottom > imgBottom || r.top < imgTop
            el.classList.toggle('vr-scene-off', off)
          })
        }
        bandRaf = requestAnimationFrame(tickBand)
      })
      .catch(() => setLoadError(true))
    return () => {
      cancelled = true
      window.clearTimeout(safety)
      window.clearTimeout(sceneTimer)
      if (bandRaf) cancelAnimationFrame(bandRaf)
      cleanups.forEach((fn) => fn())
      amenSpreadRef.current.clear()
      viewer?.destroy()
      viewerRef.current = null
    }
  }, [loaded, tourKey])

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
          {loaded ? (
            <span className="vr-scenes-tools">
              <span className="vr-scenes-div" aria-hidden="true" />
              <button
                type="button"
                className={`vr-scene${panel?.kind === 'amenities' ? ' on' : ''}`}
                aria-pressed={panel?.kind === 'amenities'}
                onClick={() => togglePanel('amenities')}
              >
                {t('vrAmenities')}
              </button>
              <button
                type="button"
                className={`vr-scene${panel?.kind === 'floorplan' ? ' on' : ''}`}
                aria-pressed={panel?.kind === 'floorplan'}
                onClick={() => togglePanel('floorplan')}
              >
                {t('vrFloorplan')}
              </button>
            </span>
          ) : null}
        </div>
        <div className={`vr-stage${large ? ' vr-large' : ''}`}>
          {loaded ? (
            <>
              <div key={tourKey} ref={panoRef} className="vr-pano" aria-label={t('vrTitle')} />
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
              onClick={() => {
                webglRetryRef.current = 0
                setLoaded(true)
              }}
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
                        {isVrPlaceholderImage(amen.image) ? (
                          <VrImagePlaceholder title={amen.title} variant="large" />
                        ) : (
                          <img src={vrFile(amen.image)} alt={amen.title} loading="lazy" decoding="async" />
                        )}
                        <figcaption>{amen.title}</figcaption>
                      </figure>
                    ) : null}
                    <div className="vr-amen-grid">
                      {VR_INFOS.map((a) => {
                        const ph = isVrPlaceholderImage(a.image)
                        return (
                          <button
                            key={a.id}
                            type="button"
                            className={`vr-amen${a.id === amenSel ? ' on' : ''}`}
                            onClick={() => setAmenSel(a.id)}
                            aria-pressed={a.id === amenSel}
                          >
                            {ph ? (
                              <VrImagePlaceholder title={a.title} variant="thumb" />
                            ) : (
                              <>
                                <img src={vrFile(a.image)} alt="" loading="lazy" decoding="async" />
                                <span>{a.title}</span>
                              </>
                            )}
                          </button>
                        )
                      })}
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
                        {isVrPlaceholderImage(info.file) ? (
                          <VrImagePlaceholder title={info.label} variant="large" />
                        ) : (
                          <img src={vrFile(info.file)} alt={info.label} loading="lazy" decoding="async" />
                        )}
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
