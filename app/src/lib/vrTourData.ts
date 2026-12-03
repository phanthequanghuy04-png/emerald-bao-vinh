/**
 * Du lieu tour VR360 rieng cua web (Pannellum, tu host 100%).
 * Nguon: pano.xml + config.js cua tour goc (anh 360 va anh tien ich cua
 * chinh du an, da tai ve host tren web minh). Hotspot: yaw = pan (chuan
 * hoa ve [-180, 180]), pitch = tilt. Anh 360 la anh cua du an (anh 360
 * duy nhat hien co); muon anh 360 hoan toan moi phai chup lai tai cong
 * truong bang may 360.
 *
 * LUU Y VE TRUONG `dist`: gia tri lay tu thuoc tinh `description` cua
 * hotspot trong pano.xml goc, NHUNG KHONG PHAI khoang cach that (met).
 * Chung minh: cung mot dia diem co gia tri khac nhau tuy canh (Sân bay
 * Phú Bài: 130 o canh Toàn Cảnh, 80 o canh Tiện Ích/Mặt Bằng; Sông Hương:
 * 115 / 120 / 80); hai noi cach xa nhau rat khac lai cung gia tri
 * (Kinh thành Huế 80 — cach ~5 km — va Biển Thuận An 85 — cach ~15 km).
 * Day nhieu kha nang la khoang cach 3D trong khong gian ao cua Pano2VR
 * hoac gia tri mac dinh cua tac gia goc. Vi vay web KHONG hien thi so
 * khoang cach o tooltip/panel hotspot (chi hien ten); truong `dist` chi
 * giu lai lam du lieu goc, khong dung de hien thi.
 *
 * KIEM CHUNG VI TRI (2026-12-03, doi chieu pano.xml goc):
 * - Canh Toan Canh: 34/34 khop tuyet doi (ten, dist, yaw = pan chuan hoa
 *   [-180, 180], pitch = tilt) so voi pano.xml node11.
 * - Canh Tien Ich / Mat Bang: KHONG doi chieu truc tiep duoc — file
 *   pano.xml tren tour goc chi chua node11 (da kiem chung: chi 1 lan
 *   xuat hien Point01, khong co muc node9/node10); XML rieng cua node9/
 *   node10 khong tim thay duong dan tu cac file skin/config. Doi chieu
 *   cheo Tien Ich vs Mat Bang theo ten dia diem: 24/31 trung tuyet doi,
 *   6 lech nho (<=4,9 do yaw — co the do vi tri may khac nhau), 1 lech lon
 *   CAN KIEM TRA BANG MAT tren tour goc: "Cho Bao Vinh" yaw -77,21 do
 *   (Tien Ich) vs -100,5 do (Mat Bang), lech 23,29 do.
 *
 * MAU SKIN GOC Pano2VR cho hotspot thong tin (skin.js BDS_Bao_Vinh.ggsk,
 * da doc truc tiep — Huy doi huong 17:28: lam GIONG ban goc):
 * - base (ht_info_center): line trang 2px dai 170px, nhan o 180px tren
 *   diem, line scale 500ms linear.
 * - v1 (ht_info_center_v1): line 125px, nhan o 134px, scale 1000ms ease.
 * - v2 (ht_info_center_v2): line 230px, nhan o 233px, scale 1000ms ease.
 * - Cham: tron trang 6px + vong lan `spread` (outline trang no 0->10px,
 *   mo dan, 1s linear, lap vo han). Nhan: pill gradient teal
 *   (#0F6F73->#16897F->#1AA39A), vien trang 1px, bo 10px, chu trang 14px,
 *   CHI HIEN TEN (ban goc khong hien khoang cach).
 * - Hien/an: chi hien khi hotspot o dai giua man hinh (pxp 30-70);
 *   cham hien ngay (transition 0s), line + nhan scale dan.
 * Map mau theo TEN DIA DIEM (id Point bi lech giua cac node, khong dung
 * lam khoa): v2 = Song Huong / UBND TP Hue / Cho dau moi / Cau Bai Dau /
 * Cau so 1; v1 = Cho Dong Ba / UBND Phu Xuan / Don Mang Ca / Cau Bao
 * Vinh / Song An Hoa / Song Dong Ba / THPT Nguyen Hue / BV Trung uong
 * Hue; con lai base. Ap cho ca 3 canh (gia dinh tac gia goc giu cung
 * mau cho cung dia diem o cac node — can kiem chung bang mat).
 *
 * HIEU CHINH 2026-12-03 (vr-data-corrected.json, doi chieu file goc):
 * - 31 icon tien ich VR_AMENITY_ICONS: VERIFIED 31/31 (pan, tilt, size,
 *   contentId) so voi window.SKIN_CONFIG.customHotspots, config.js L3742.
 * - Canh Toan Canh: VERIFIED 34/34 so voi pano.xml node11.
 * - Canh Tien Ich / Mat Bang: UNVERIFIED — khong co file nguon nao chua
 *   toa do Point cua node9/node10 (pano.xml chi co node11; node9.xml /
 *   node10.xml / pano9.xml tra 404; config.js khong co muc Point) nen
 *   GIU NGUYEN SO CU, khong tu doi. Rieng "Cho Bao Vinh" Mat Bang giu
 *   -100,5 do (ung vien -77,21 do nhu Tien Ich CHI ap dung sau khi kiem
 *   tra bang mat voi tour goc). Khong ap dung do lech khung anh uoc luong
 *   -7 do Toan Canh (chua do truc tiep bang pixel song song).
 */

export type VrSceneId = 'toan-canh' | 'tien-ich' | 'mat-bang'

export interface VrHotspot {
  id: string
  title: string
  dist: string
  yaw: number
  pitch: number
  scene?: VrSceneId
}

export interface VrScene {
  id: VrSceneId
  label: string
  panorama: string
  yaw: number
  pitch: number
  hotspots: VrHotspot[]
}

/** Mẫu skin gốc theo tên địa điểm — xem ghi chú ở đầu file.
 * LƯU Ý (thiết kế mới 2026-12-03, Huy chốt làm đẹp hơn gốc): độ dài line
 * theo mẫu (base 170 / v1 125 / v2 230px) KHÔNG còn dùng — line mới thống
 * nhất 84px mảnh, nhãn thủy tinh; vrTemplate chỉ giữ lại để tham khảo. */
export const VR_TEMPLATE_BY_TITLE: Record<string, 'v1' | 'v2'> = {
  'Sông Hương': 'v2',
  'UBND Thành phố Huế': 'v2',
  'Chợ đầu mối': 'v2',
  'Cầu Bãi Dâu': 'v2',
  'Cầu số 1 (cầu quy hoạch)': 'v2',
  'Chợ Đông Ba': 'v1',
  'UBND Phường Phú Xuân': 'v1',
  'Đồn Mang Cá': 'v1',
  'Cầu Bao Vinh': 'v1',
  'Sông An Hòa': 'v1',
  'Sông Đông Ba': 'v1',
  'Trường THPT Nguyễn Huệ': 'v1',
  'Bệnh viện Trung ương Huế': 'v1',
}

export function vrTemplate(title: string): 'base' | 'v1' | 'v2' {
  return VR_TEMPLATE_BY_TITLE[title.trim()] ?? 'base'
}

/**
 * Góc nhìn (FOV) — TÍNH ĐỘNG theo khổ màn hình, KHÔNG hard-code một hfov.
 * Pano2VR lưu fov DỌC (vFov), Pannellum dùng fov NGANG (hfov):
 * hfov = 2·atan(tan(vFov/2)·aspect), aspect = rộng/cao khung pano.
 * Số fov GỐC chính xác CHƯA đo được từ file (không có trong pano.xml /
 * config.js / skin.js) — vFov mặc định 68° giữ tương đương khung hình hiện
 * tại (hfov 100 ở 16:9). Cần đo live trên tour gốc (player.getFov() từng
 * node) rồi chỉnh đúng một dòng VR_DEFAULT_VFOV này.
 * Kẹp Pannellum phải nới theo (báo cáo A4): vFov 90° ở 16:9 cho hfov 121,3°
 * (vượt max 120 mặc định) → max 140; vFov ≤75° ở 9:16 cho hfov <50°
 * (dưới min 50 mặc định; vFov 68° ở 9:16 chỉ còn hfov ≈41,5°) → min 30.
 */
export const VR_DEFAULT_VFOV = 68
export const VR_MIN_HFOV = 30
export const VR_MAX_HFOV = 140

export function vrHfovForAspect(vfovDeg: number, aspect: number): number {
  const v = (vfovDeg * Math.PI) / 180
  return (2 * Math.atan(Math.tan(v / 2) * aspect) * 180) / Math.PI
}

/** Ảnh preview cho nút chuyển cảnh: ảnh pano của chính cảnh đích (file đã
 * có trong repo, hiển thị object-fit:cover trong khung tròn). KHÔNG dùng
 * file preview_nodeimage_a_node{9,10,11}.jpg của gốc (không có trong repo). */
export const VR_SCENE_PREVIEW: Record<VrSceneId, string> = {
  'toan-canh': 'vr/pano/toan-canh.webp',
  'tien-ich': 'vr/pano/tien-ich.webp',
  'mat-bang': 'vr/pano/mat-bang.webp',
}

export interface VrAmenityIcon {
  hsId: string
  /** Số hiện trong vòng tròn icon. */
  num: string
  pan: number
  tilt: number
  /** Cỡ vòng tròn theo gốc: 25 mặc định, 20, 36 cho 2 cụm tháp. */
  size: number
  title: string
  /** Ảnh mở ở chế độ full khi bấm (đường dẫn vr/... như VR_INFOS). */
  images: string[]
}

const INFO_IMG = 'vr/assets/info-image/'

/**
 * Lớp 31 icon customHotspots ở cảnh Tiện Ích (node9) — theo đúng
 * window.SKIN_CONFIG.customHotspots của tour gốc (báo cáo điều tra A1).
 * Tất cả nodeId node9, bấm mở ảnh ở chế độ full. 4 tiện ích KHÔNG có ảnh
 * riêng (#25 Café Booth, #28 Vườn treo Nhiệt đới, #32 Vườn Nhài Tây,
 * #38 Vườn Bằng Lăng) dùng anh-minh-hoa.webp — file tien-ich-25/28/32/38.webp
 * KHÔNG tồn tại, đừng trỏ tới. #22+#25 chung 1 icon hiển số "25" mở
 * anh-minh-hoa.webp; tien-ich-22.webp mồ côi (không icon nào trỏ tới) nên
 * không có icon riêng. Gốc #40 có 2 icon (2 vị trí) cùng mở
 * tien-ich-40.webp, nhưng web mình chỉ giữ 1 icon (hs_v44siv) và 1 mục
 * panel (info_ebv_v44siv) — bản trùng hs_jz44e7 / info_ebv_jz44e7 đã bỏ.
 * Node10/node11 KHÔNG có customHotspot. Lớp polygon mặt bằng (53 đa giác
 * LK05/LK06/LK07) CHƯA làm trong đợt này.
 */
export const VR_AMENITY_ICONS: VrAmenityIcon[] = [
  { hsId: 'hs_7dfbmf', num: '1', pan: 53, tilt: -62, size: 25, title: '1. Bể bơi người lớn', images: [`${INFO_IMG}tien-ich-01.webp`] },
  { hsId: 'hs_d4a93v', num: '2', pan: 57.8, tilt: -59.9, size: 25, title: '2. Bể bơi trẻ em', images: [`${INFO_IMG}tien-ich-02.webp`] },
  { hsId: 'hs_h3eamv', num: '3–10', pan: 47.6, tilt: -60.2, size: 36, title: '3 - 10. Tháp Tây', images: [`${INFO_IMG}tien-ich-03.webp`, `${INFO_IMG}tien-ich-04.webp`, `${INFO_IMG}tien-ich-05.webp`, `${INFO_IMG}tien-ich-06.webp`, `${INFO_IMG}tien-ich-07.webp`, `${INFO_IMG}tien-ich-08.webp`, `${INFO_IMG}tien-ich-09.webp`, `${INFO_IMG}tien-ich-10.webp`] },
  { hsId: 'hs_sxusmh', num: '11–18', pan: -39.1, tilt: -60.7, size: 36, title: '11 - 18. Tháp Đông', images: [`${INFO_IMG}tien-ich-11.webp`, `${INFO_IMG}tien-ich-12.webp`, `${INFO_IMG}tien-ich-13.webp`, `${INFO_IMG}tien-ich-14.webp`, `${INFO_IMG}tien-ich-15.webp`, `${INFO_IMG}tien-ich-16.webp`, `${INFO_IMG}tien-ich-17.webp`, `${INFO_IMG}tien-ich-18.webp`] },
  { hsId: 'hs_cdlwir', num: '19', pan: -45.3, tilt: -62.6, size: 25, title: '19. Bãi đỗ xe Phố đi bộ', images: [`${INFO_IMG}tien-ich-19.webp`] },
  { hsId: 'hs_8x3j45', num: '20', pan: -10.7, tilt: -76, size: 25, title: '20. Vườn thiền', images: [`${INFO_IMG}tien-ich-20.webp`] },
  { hsId: 'hs_a35bro', num: '21', pan: -28.1, tilt: -76.9, size: 25, title: '21. Khu vui chơi trẻ em', images: [`${INFO_IMG}tien-ich-21.webp`] },
  { hsId: 'hs_vo7g27', num: '25', pan: -57.2, tilt: -80.1, size: 25, title: '25. Café Booth', images: [`${INFO_IMG}anh-minh-hoa.webp`] },
  { hsId: 'hs_dve8uc', num: '23', pan: -41.1, tilt: -78.3, size: 25, title: '23. Đường dạo Hương Giang', images: [`${INFO_IMG}tien-ich-23-v2.webp`] },
  { hsId: 'hs_l8h0ut', num: '24', pan: -34.1, tilt: -82.3, size: 25, title: '24. Quảng trường', images: [`${INFO_IMG}tien-ich-24.webp`] },
  { hsId: 'hs_qdinf7', num: '26', pan: -55.8, tilt: -83.9, size: 20, title: '26. Thác nước Ngọc Lục Bảo', images: [`${INFO_IMG}tien-ich-26.webp`] },
  { hsId: 'hs_186udj', num: '27', pan: -62.5, tilt: -82.5, size: 20, title: '27. Biểu tượng dự án', images: [`${INFO_IMG}tien-ich-27.webp`] },
  { hsId: 'hs_jbxui0', num: '28', pan: -71.4, tilt: -83.9, size: 20, title: '28. Vườn treo Nhiệt đới', images: [`${INFO_IMG}anh-minh-hoa.webp`] },
  { hsId: 'hs_z90gu2', num: '29', pan: -80.1, tilt: -81.5, size: 20, title: '29. Cây ánh sáng', images: [`${INFO_IMG}tien-ich-29.webp`] },
  { hsId: 'hs_5eqsqa', num: '30', pan: 54.4, tilt: -68.4, size: 25, title: '30. Sân bóng rổ', images: [`${INFO_IMG}tien-ich-30.webp`] },
  { hsId: 'hs_km0gcy', num: '31', pan: 58.7, tilt: -71.1, size: 25, title: '31. Vườn thể thao', images: [`${INFO_IMG}tien-ich-31.webp`] },
  { hsId: 'hs_br8zqc', num: '32', pan: -54, tilt: -62.8, size: 25, title: '32. Vườn Nhài Tây', images: [`${INFO_IMG}anh-minh-hoa.webp`] },
  { hsId: 'hs_fs3qr2', num: '33', pan: -67.6, tilt: -63.2, size: 25, title: '33. Vườn Lộc Thủy', images: [`${INFO_IMG}tien-ich-33.webp`] },
  { hsId: 'hs_74l4zs', num: '34', pan: -78.2, tilt: -66.2, size: 25, title: '34. Vườn Hoàng Lan', images: [`${INFO_IMG}tien-ich-34.webp`] },
  { hsId: 'hs_3cshbm', num: '35', pan: -69.6, tilt: -54.9, size: 25, title: '35. Vườn Trúc', images: [`${INFO_IMG}tien-ich-35.webp`] },
  { hsId: 'hs_q79o2g', num: '36', pan: -100.2, tilt: -63.2, size: 25, title: '36. Vườn Hoàng Yến', images: [`${INFO_IMG}tien-ich-36.webp`] },
  { hsId: 'hs_ayeyh0', num: '37', pan: -98.1, tilt: -57.2, size: 25, title: '37. Vườn Anh Đào', images: [`${INFO_IMG}tien-ich-37.webp`] },
  { hsId: 'hs_mdc8k0', num: '38', pan: -111.4, tilt: -64.6, size: 25, title: '38. Vườn Bằng Lăng', images: [`${INFO_IMG}anh-minh-hoa.webp`] },
  { hsId: 'hs_3h7azy', num: '39', pan: -125.5, tilt: -69.7, size: 25, title: '39. Vườn Sơn Thủy', images: [`${INFO_IMG}tien-ich-39.webp`] },
  { hsId: 'hs_v44siv', num: '40', pan: 30.1, tilt: -66.5, size: 25, title: '40. Tuyến phố đi bộ', images: [`${INFO_IMG}tien-ich-40.webp`] },
  // (Đã bỏ bản trùng hs_jz44e7 num '40' pan -22.7 — gốc có 2 icon #40 nhưng
  // web mình chỉ giữ 1 để khỏi hiện trùng 2 lần trong DOM, sửa 2026-12-03.)
  { hsId: 'hs_fr753z', num: '41', pan: 4.1, tilt: -65.9, size: 25, title: '41. Cổng Bắc', images: [`${INFO_IMG}tien-ich-41.webp`] },
  { hsId: 'hs_ac1kj5', num: '42', pan: -168.91, tilt: -65.4, size: 25, title: '42. Cổng Nam', images: [`${INFO_IMG}tien-ich-42.webp`] },
  { hsId: 'hs_o6nmpq', num: '43', pan: -85.7, tilt: -83.9, size: 20, title: '43. Bãi đỗ xe số 1', images: [`${INFO_IMG}tien-ich-43.webp`] },
  { hsId: 'hs_rtdij8', num: '44', pan: -96.4, tilt: -58.7, size: 25, title: '44. Bãi đỗ xe số 2', images: [`${INFO_IMG}tien-ich-44-v2.webp`] },
  { hsId: 'hs_lx1pol', num: '45', pan: -173.4, tilt: -67.7, size: 25, title: '45. Bãi đỗ xe số 3', images: [`${INFO_IMG}tien-ich-45.webp`] },
]

/**
 * File khung den "Anh minh hoa" cua tour goc — NOI DUNG GOC cua file
 * (1280x714, nen den chu trang), khong phai loi tai anh. Tour goc cung
 * dung file nay cho 4 tien ich khong co anh that + 1 muc chung (xem
 * VR_PLACEHOLDER_IDS). Web KHONG hien file nay nua — cac cho dung anh
 * deu doi sang placeholder thiet ke (VrImagePlaceholder) thay vi khung
 * den. KHONG bia anh that, KHONG tao anh AI gia lam anh that.
 */
export const VR_PLACEHOLDER_IMAGE = `${INFO_IMG}anh-minh-hoa.webp`

/** 5 muc dung placeholder thiet ke (4 tien ich + 1 muc chung). */
export const VR_PLACEHOLDER_IDS = [
  'info_ebv_vo7g27', // 25. Café Booth
  'info_ebv_jbxui0', // 28. Vườn treo Nhiệt đới
  'info_ebv_br8zqc', // 32. Vườn Nhài Tây
  'info_ebv_mdc8k0', // 38. Vườn Bằng Lăng
  'info_mufaiq', // Ảnh minh họa (mục chung; cũng ở panel Thông tin dự án)
]

export function isVrPlaceholderImage(src: string): boolean {
  return src.endsWith('/anh-minh-hoa.webp')
}

/** Số thứ tự ở đầu tiêu đề ("25. Café Booth" → "25"; "Ảnh minh họa" → null). */
export function vrPlaceholderNum(title: string): string | null {
  const m = title.trim().match(/^(\d+(?:\s*[–-]\s*\d+)?)\./)
  return m ? m[1].replace(/\s+/g, '') : null
}

/** Tên tiện ích đã bỏ tiền tố số ("25. Café Booth" → "Café Booth"). */
export function vrPlaceholderName(title: string): string {
  return title.replace(/^\d+(?:\s*[–-]\s*\d+)?\.\s*/, '').trim() || title
}

/**
 * CỤM ICON TIỆN ÍCH QUÁ GẦN NHAU ở cảnh Tiện Ích — GOM CỤM (quyết định
 * triển khai 2026-12-03, làm KHÁC GỐC có chủ ý, ghi rõ lý do):
 * Khoảng cách góc THẬT trên mặt cầu (công thức cos cầu, báo cáo nghiên
 * cứu §d): 27–28: 1,75°; 28–43: 1,52°; 27–26: 1,61°; 25–27: 2,53°;
 * 28–29: 2,64°; 29–43: 2,50°; 24–26: 3,03°; 21–23: 3,11°; 23–25: 3,50°;
 * 25–28: 4,26°. Ở hfov ~60° trên pano rộng ~945px, 1° ≈ 15px gần tâm
 * khung → hai icon 20–25px cách nhau 1,5° chỉ tách ~23px → ĐÈ NHAU là
 * đúng hình học, KHÔNG phải lỗi dữ liệu (pan/tilt đã khớp tuyệt đối
 * config.js). Bản gốc KHÔNG xử lý gì (size cố định 20/25/36px, không
 * gom cụm, không scale theo zoom) nên gốc cũng đè nhau như vậy.
 * CÁCH CHỌN: gom mỗi cụm thành 1 badge hiện số lượng, bấm để MỞ RỘNG
 * tại chỗ (hiện đủ icon thành viên ở đúng vị trí gốc, bấm lại để thu
 * gọn) — thay vì ẩn icon theo zoom hay mở panel danh sách.
 * Lý do: (1) "giữ đủ 31 icon bấm được": mở rộng tại chỗ giữ mọi icon
 * chạm được trực tiếp trong pano (kể cả 4 icon placeholder 25/28/32/38
 * vẫn mở được Lightbox); ẩn theo zoom hay mở panel đều làm icon mất
 * khỏi pano; (2) ở góc mở đầu, zoom-gating sẽ giấu hẳn icon cho tới
 * khi người dùng tự zoom vào — mà trên mobile 390px ngay cả hfov tối
 * thiểu 30° thì 1,5° cũng chỉ ~19px, vẫn chạm nhau; (3) panel gallery
 * (danh sách) vẫn tới được bằng nút "Tiện ích" ở thanh điều khiển nên
 * không cần badge mở panel nữa. Mặc định cụm THU GỌN (ảnh mặc định
 * sạch, không còn icon đè nhau); chỉ khi người dùng chủ động bấm badge
 * thì icon thành viên mới hiện (lúc đó chúng vẫn ở gần nhau, nhưng là
 * lựa chọn của người dùng và có thể zoom thêm để chạm riêng từng icon).
 * Icon thành viên KHÔNG bị xóa khỏi dữ liệu (VR_AMENITY_ICONS vẫn đủ
 * 31, pan/tilt/size giữ nguyên 100%) — chỉ ẩn khỏi pano khi cụm thu
 * gọn (class vr-amen-hidden), hiện lại khi mở rộng.
 * Badge đặt ở trọng tâm cụm (trung bình pan/tilt của các icon thành
 * viên). 3 cụm này chính là 3 cụm Huy chỉ ra (18:36 2026-12-03): giữa
 * (21/23/25/27/28/29/43), phải (3–10/1/2), trái (37/44). Cụm giữa gồm
 * thêm 24 + 26 (cũng chỉ cách 3,0°–3,5°). Hai cặp còn chạm nhẹ ở mép
 * (11–18/19, 30/31 — desktop chỉ ~2px, mobile ~6–10px, số vẫn đọc
 * được) KHÔNG gom thêm để khỏi giấu quá nhiều icon; zoom vào là tách
 * hẳn (đã kiểm chứng: zoom 2 nấc trên mobile 390px → 0 cặp chồng).
 */
export const VR_AMENITY_CLUSTERS: Array<{
  id: string
  members: string[]
  pan: number
  tilt: number
}> = [
  {
    id: 'mid',
    members: [
      'hs_a35bro', // 21. Khu vui chơi trẻ em
      'hs_dve8uc', // 23. Đường dạo Hương Giang
      'hs_l8h0ut', // 24. Quảng trường
      'hs_vo7g27', // 25. Café Booth
      'hs_qdinf7', // 26. Thác nước Ngọc Lục Bảo
      'hs_186udj', // 27. Biểu tượng dự án
      'hs_jbxui0', // 28. Vườn treo Nhiệt đới
      'hs_z90gu2', // 29. Cây ánh sáng
      'hs_o6nmpq', // 43. Bãi đỗ xe số 1
    ],
    pan: -57.3,
    tilt: -81.5,
  },
  {
    id: 'east',
    members: [
      'hs_7dfbmf', // 1. Bể bơi người lớn
      'hs_d4a93v', // 2. Bể bơi trẻ em
      'hs_h3eamv', // 3–10. Tháp Tây
    ],
    pan: 52.8,
    tilt: -60.7,
  },
  {
    id: 'west',
    members: [
      'hs_ayeyh0', // 37. Vườn Anh Đào
      'hs_rtdij8', // 44. Bãi đỗ xe số 2
    ],
    pan: -97.3,
    tilt: -58,
  },
]

/** Tìm cụm chứa một icon tiện ích (theo hsId), hoặc undefined. */
export function vrAmenityClusterOf(hsId: string) {
  return VR_AMENITY_CLUSTERS.find((c) => c.members.includes(hsId))
}

export const VR_SCENES: VrScene[] = [
  {
    id: 'toan-canh',
    label: 'Toàn Cảnh',
    panorama: 'vr/pano/toan-canh.webp',
    yaw: 0,
    pitch: -33,
    hotspots: [
      { id: 'ht_node_1', title: 'Tiện Ích', dist: '', yaw: 19.62, pitch: -20.6, scene: 'tien-ich' },
      { id: 'Point03', title: 'Trường tiểu học Số 1 Hương Vinh', dist: '255', yaw: -12.4, pitch: -23.15 },
      { id: 'Point04', title: 'Phố cổ Bao Vinh', dist: '200', yaw: 11.31, pitch: -16.58 },
      { id: 'Point05', title: 'Sông Hương', dist: '115', yaw: 19.05, pitch: -15.6 },
      { id: 'Point06', title: 'Trường THPT Hương Vinh', dist: '80', yaw: -39.49, pitch: -29.66 },
      { id: 'Point07', title: 'Chợ Hương Sơ', dist: '170', yaw: -129.89, pitch: -36.96 },
      { id: 'Point08', title: 'Bệnh viện Da liễu TP. Huế', dist: '80', yaw: -72.88, pitch: -32.37 },
      { id: 'Point10', title: 'Chợ Đông Ba', dist: '100', yaw: -34.85, pitch: -3.9 },
      { id: 'Point12', title: 'UBND Phường Phú Xuân', dist: '80', yaw: -41.43, pitch: -11.42 },
      { id: 'Point32', title: 'Đồn Mang Cá', dist: '120', yaw: -17.42, pitch: -14.37 },
      { id: 'Point33', title: 'UBND Phường Hóa Châu', dist: '90', yaw: 65.74, pitch: -15.81 },
      { id: 'Point34', title: 'Làng hoa giấy Thanh Tiên', dist: '150', yaw: 66.51, pitch: -9.01 },
      { id: 'Point09', title: 'Cầu Trường Tiền', dist: '235', yaw: -37.96, pitch: -3.58 },
      { id: 'Point11', title: 'UBND Thành phố Huế', dist: '165', yaw: -40.41, pitch: -3.25 },
      { id: 'Point13', title: 'Chợ đầu mối', dist: '265', yaw: 5.12, pitch: -9.09 },
      { id: 'Point14', title: 'Bệnh viện Quân Y 268', dist: '85', yaw: -59.35, pitch: -14.25 },
      { id: 'Point01', title: 'Kinh thành Huế', dist: '80', yaw: -64.13, pitch: -5.75 },
      { id: 'Point15', title: 'Bệnh viện Y học cổ truyền', dist: '80', yaw: -93.38, pitch: -7.81 },
      { id: 'Point16', title: 'Biển Thuận An', dist: '85', yaw: 31.84, pitch: -0.62 },
      { id: 'Point17', title: 'Cầu Bạch Yến', dist: '80', yaw: -69.62, pitch: -19.38 },
      { id: 'Point18', title: 'Ngọ Môn', dist: '185', yaw: -53.89, pitch: -4.2 },
      { id: 'Point19', title: 'Chợ Bao Vinh', dist: '80', yaw: 26.5, pitch: -19.1 },
      { id: 'Point20', title: 'Cầu Bao Vinh', dist: '80', yaw: 5.77, pitch: -16.72 },
      { id: 'Point21', title: 'Cầu Bãi Dâu', dist: '250', yaw: 5.93, pitch: -14.84 },
      { id: 'Point23', title: 'Cầu số 1 (cầu quy hoạch)', dist: '140', yaw: -17.15, pitch: -21.53 },
      { id: 'Point24', title: 'Sông An Hòa', dist: '80', yaw: -27.0, pitch: -22.4 },
      { id: 'Point25', title: 'Sông Đông Ba', dist: '100', yaw: -27.57, pitch: -8.23 },
      { id: 'Point26', title: 'Trường THPT Nguyễn Huệ', dist: '140', yaw: -49.7, pitch: -5.96 },
      { id: 'Point27', title: 'Bệnh viện Trung ương Huế', dist: '290', yaw: -45.6, pitch: -2.78 },
      { id: 'Point28', title: 'Bến xe phía Bắc', dist: '80', yaw: -140.26, pitch: -5.98 },
      { id: 'Point29', title: 'Hướng đi đến Sân bay Phú Bài', dist: '130', yaw: -16.81, pitch: -1.0 },
      { id: 'Point30', title: 'Hướng đi đến Phá Tam Giang', dist: '80', yaw: 116.4, pitch: -1.0 },
      { id: 'Point31', title: 'Hướng đi đến Rừng Rú Chá', dist: '80', yaw: 75.93, pitch: -1.3 },
      { id: 'Point02', title: 'Mặt Bằng', dist: '', yaw: -35.74, pitch: -40.18, scene: 'mat-bang' },
    ],
  },
  {
    id: 'tien-ich',
    label: 'Tiện Ích',
    panorama: 'vr/pano/tien-ich.webp',
    yaw: 0,
    pitch: -55,
    hotspots: [
      { id: 'Point01', title: 'Trường tiểu học Số 1 Hương Vinh', dist: '80', yaw: -159.87, pitch: -67.7 },
      { id: 'Point02', title: 'Phố cổ Bao Vinh', dist: '160', yaw: -110.35, pitch: -35.64 },
      { id: 'Point03', title: 'Sông Hương', dist: '120', yaw: -86.0, pitch: -30.0 },
      { id: 'Point04', title: 'Trường THPT Hương Vinh', dist: '135', yaw: 99.43, pitch: -54.41 },
      { id: 'Point05', title: 'Chợ Hương Sơ', dist: '80', yaw: 55.51, pitch: -22.69 },
      { id: 'Point06', title: 'Bệnh viện Da liễu TP. Huế', dist: '80', yaw: 80.47, pitch: -34.32 },
      { id: 'Point07', title: 'Toàn Cảnh', dist: '', yaw: 70.18, pitch: -54.64, scene: 'toan-canh' },
      { id: 'Point08', title: 'Mặt Bằng', dist: '', yaw: -55.5, pitch: -54.28, scene: 'mat-bang' },
      { id: 'Point09', title: 'Kinh thành Huế', dist: '80', yaw: 133.34, pitch: -8.62 },
      { id: 'Point10', title: 'Cầu Trường Tiền', dist: '140', yaw: 177.54, pitch: -5.91 },
      { id: 'Point11', title: 'Chợ Đông Ba', dist: '80', yaw: -177.88, pitch: -6.48 },
      { id: 'Point12', title: 'Chợ đầu mối', dist: '80', yaw: -132.53, pitch: -13.21 },
      { id: 'Point13', title: 'UBND Phường Phú Xuân', dist: '80', yaw: 161.39, pitch: -19.48 },
      { id: 'Point32', title: 'Đồn Mang Cá', dist: '120', yaw: -164.23, pitch: -30.26 },
      { id: 'Point33', title: 'UBND Phường Hóa Châu', dist: '90', yaw: -45.93, pitch: -17.21 },
      { id: 'Point34', title: 'Làng hoa giấy Thanh Tiên', dist: '150', yaw: -57.64, pitch: -10.61 },
      { id: 'Point14', title: 'Bệnh Viện Quân y 268', dist: '115', yaw: 130.65, pitch: -22.85 },
      { id: 'Point15', title: 'UBND Thành phố Huế', dist: '205', yaw: 165.78, pitch: -4.91 },
      { id: 'Point16', title: 'Bệnh viện Y học cổ truyền', dist: '80', yaw: 111.0, pitch: -9.6 },
      { id: 'Point17', title: 'Sông An Hòa', dist: '185', yaw: 147.94, pitch: -50.89 },
      { id: 'Point18', title: 'Ngọ Môn', dist: '155', yaw: 157.11, pitch: -6.35 },
      { id: 'Point19', title: 'Cầu Bạch Yến', dist: '80', yaw: 111.32, pitch: -25.93 },
      { id: 'Point20', title: 'Chợ Bao Vinh', dist: '85', yaw: -77.21, pitch: -33.81 },
      { id: 'Point21', title: 'Cầu Bao Vinh', dist: '80', yaw: -116.2, pitch: -35.6 },
      { id: 'Point22', title: 'Cầu Bãi Dâu', dist: '140', yaw: -123.2, pitch: -28.5 },
      { id: 'Point24', title: 'Cầu số 1 (cầu quy hoạch)', dist: '170', yaw: -172.7, pitch: -55.3 },
      { id: 'Point25', title: 'Sông Đông Ba', dist: '80', yaw: -172.8, pitch: -19.4 },
      { id: 'Point26', title: 'Trường THPT Nguyễn Huệ', dist: '125', yaw: 159.43, pitch: -9.82 },
      { id: 'Point27', title: 'Bệnh viện Trung ương Huế', dist: '260', yaw: 169.5, pitch: -4.2 },
      { id: 'Point28', title: 'Bến xe phía Bắc', dist: '80', yaw: 68.59, pitch: -6.52 },
      { id: 'Point29', title: 'Hướng đi đến Sân bay Phú Bài', dist: '80', yaw: -157.1, pitch: -1.5 },
      { id: 'Point30', title: 'Hướng đi đến Phá Tam Giang', dist: '80', yaw: -20.2, pitch: -1.5 },
      { id: 'Point31', title: 'Hướng đi đến Rừng Rú Chá', dist: '80', yaw: -59.3, pitch: -1.8 },
    ],
  },
  {
    id: 'mat-bang',
    label: 'Mặt Bằng',
    panorama: 'vr/pano/mat-bang.webp',
    // Góc mở đầu suy luận từ quan sát tour gốc (báo cáo điều tra A4):
    // gốc mở Mặt Bằng đã thấy "Trường tiểu học" (yaw -159,87) và "Cầu số 1"
    // (yaw -172,7) → yaw ≈ -166 (trung điểm), pitch ≈ -60. Đã kiểm chứng bằng
    // phép chiếu 3D với hfov 100: 2 điểm có pxp 51,7 / 47,2 (trong khung) trên
    // cả desktop và mobile. Dùng tạm cho tới khi đo được số thô từ tour gốc
    // (player.getPan()/getTilt()/getFov() live) rồi chỉnh một dòng.
    yaw: -166,
    pitch: -60,
    hotspots: [
      { id: 'Point02', title: 'Trường tiểu học Số 1 Hương Vinh', dist: '80', yaw: -159.87, pitch: -67.7 },
      { id: 'Point03', title: 'Phố cổ Bao Vinh', dist: '160', yaw: -110.35, pitch: -35.64 },
      { id: 'Point04', title: 'Sông Hương', dist: '80', yaw: -86.0, pitch: -30.0 },
      { id: 'Point05', title: 'Trường THPT Hương Vinh', dist: '135', yaw: 99.43, pitch: -54.41 },
      { id: 'Point06', title: 'Chợ Hương Sơ', dist: '80', yaw: 55.51, pitch: -22.69 },
      { id: 'Point07', title: 'Bệnh viện Da liễu TP. Huế', dist: '80', yaw: 80.47, pitch: -34.32 },
      { id: 'Point08', title: 'Toàn Cảnh', dist: '', yaw: 70.18, pitch: -54.64, scene: 'toan-canh' },
      { id: 'Point10', title: 'Kinh thành Huế', dist: '80', yaw: 138.23, pitch: -10.9 },
      { id: 'Point11', title: 'Cầu Trường Tiền', dist: '140', yaw: 177.54, pitch: -5.91 },
      { id: 'Point18', title: 'Cầu Bạch Yến', dist: '80', yaw: 111.79, pitch: -25.85 },
      { id: 'Point12', title: 'Chợ Đông Ba', dist: '80', yaw: -177.71, pitch: -6.31 },
      { id: 'Point13', title: 'Chợ đầu mối', dist: '80', yaw: -132.53, pitch: -13.21 },
      { id: 'Point14', title: 'UBND Phường Phú Xuân', dist: '80', yaw: 162.11, pitch: -19.71 },
      { id: 'Point32', title: 'Đồn Mang Cá', dist: '120', yaw: -164.23, pitch: -30.26 },
      { id: 'Point33', title: 'UBND Phường Hóa Châu', dist: '90', yaw: -45.93, pitch: -17.21 },
      { id: 'Point34', title: 'Làng hoa giấy Thanh Tiên', dist: '150', yaw: -57.64, pitch: -10.61 },
      { id: 'Point15', title: 'Bệnh Viện Quân y 268', dist: '115', yaw: 130.65, pitch: -22.85 },
      { id: 'Point16', title: 'UBND Thành phố Huế', dist: '215', yaw: 165.78, pitch: -5.01 },
      { id: 'Point01', title: 'Tiện Ích', dist: '', yaw: -59.97, pitch: -53.01, scene: 'tien-ich' },
      { id: 'Point17', title: 'Sông An Hòa', dist: '185', yaw: 147.94, pitch: -50.89 },
      { id: 'Point09', title: 'Ngọ Môn', dist: '165', yaw: 158.82, pitch: -6.56 },
      { id: 'Point19', title: 'Bệnh viện Y học cổ truyền', dist: '80', yaw: 111.0, pitch: -9.6 },
      { id: 'Point20', title: 'Chợ Bao Vinh', dist: '80', yaw: -100.5, pitch: -37.5 },
      { id: 'Point21', title: 'Cầu Bao Vinh', dist: '80', yaw: -116.2, pitch: -35.6 },
      { id: 'Point22', title: 'Cầu Bãi Dâu', dist: '140', yaw: -123.2, pitch: -28.5 },
      { id: 'Point24', title: 'Cầu số 1 (cầu quy hoạch)', dist: '170', yaw: -172.7, pitch: -55.3 },
      { id: 'Point25', title: 'Sông Đông Ba', dist: '80', yaw: -172.8, pitch: -19.4 },
      { id: 'Point26', title: 'Trường THPT Nguyễn Huệ', dist: '130', yaw: 159.43, pitch: -9.82 },
      { id: 'Point27', title: 'Bệnh viện Trung ương Huế', dist: '270', yaw: 169.5, pitch: -4.2 },
      { id: 'Point28', title: 'Bến xe phía Bắc', dist: '80', yaw: 68.59, pitch: -6.52 },
      { id: 'Point29', title: 'Hướng đi đến Sân bay Phú Bài', dist: '80', yaw: -157.1, pitch: -1.5 },
      { id: 'Point30', title: 'Hướng đi đến Phá Tam Giang', dist: '80', yaw: -20.2, pitch: -1.5 },
      { id: 'Point31', title: 'Hướng đi đến Rừng Rú Chá', dist: '80', yaw: -59.3, pitch: -1.8 },
    ],
  },
]

export interface VrInfo {
  id: string
  title: string
  image: string
}

/** 40 muc tien ich / thong tin du an (tu SKIN_CONFIG.infos cua tour goc,
 * da bo 1 muc trung info_ebv_jz44e7, xem ghi chu o muc info_ebv_v44siv). */
export const VR_INFOS: VrInfo[] = [
  { id: 'info_zv8veb', title: 'Bể bơi người lớn và trẻ em – Tháp Đông', image: 'vr/assets/info-image/info-image_260721_074436_28uh.webp' },
  { id: 'info_db3ij7', title: 'Công viên Hương Giang – Khu vui chơi trẻ em – Biểu tượng Dự án', image: 'vr/assets/info-image/info-image_260721_074841_3msr.webp' },
  { id: 'info_6oy1oy', title: 'Tuyến phố đi bộ', image: 'vr/assets/info-image/info-image_260721_074939_dthn.webp' },
  { id: 'info_90ywle', title: 'Vườn Lộc Thủy', image: 'vr/assets/info-image/info-image_260721_075741_hc7f.webp' },
  { id: 'info_hkc06f', title: 'Vườn thể thao', image: 'vr/assets/info-image/info-image_260721_081103_arvz.webp' },
  { id: 'info_1kcrsz', title: 'Biệt thự song lập', image: 'vr/assets/info-image/info-image_260721_093310_evqi.webp' },
  { id: 'info_2joma1', title: 'Biệt thự đơn lập ', image: 'vr/assets/info-image/info-image_260721_094606_ju85.webp' },
  { id: 'info_mufaiq', title: 'Ảnh minh họa', image: 'vr/assets/info-image/anh-minh-hoa.webp' },
  { id: 'info_xxmx7l', title: 'Hình ảnh', image: 'vr/assets/info-image/info-image_260722_020759_onno.webp' },
  { id: 'info_ebv_7dfbmf', title: '1. Bể bơi người lớn', image: 'vr/assets/info-image/tien-ich-01.webp' },
  { id: 'info_ebv_d4a93v', title: '2. Bể bơi trẻ em', image: 'vr/assets/info-image/tien-ich-02.webp' },
  { id: 'info_ebv_h3eamv', title: '3 - 10. Tháp Tây', image: 'vr/assets/info-image/tien-ich-03.webp' },
  { id: 'info_ebv_sxusmh', title: '11 - 18. Tháp Đông', image: 'vr/assets/info-image/tien-ich-11.webp' },
  { id: 'info_ebv_cdlwir', title: '19. Bãi đỗ xe Phố đi bộ', image: 'vr/assets/info-image/tien-ich-19.webp' },
  { id: 'info_ebv_a35bro', title: '21. Khu vui chơi trẻ em', image: 'vr/assets/info-image/tien-ich-21.webp' },
  { id: 'info_ebv_dve8uc', title: '23. Đường dạo Hương Giang', image: 'vr/assets/info-image/tien-ich-23-v2.webp' },
  { id: 'info_ebv_l8h0ut', title: '24. Quảng trường', image: 'vr/assets/info-image/tien-ich-24.webp' },
  { id: 'info_ebv_qdinf7', title: '26. Thác nước Ngọc Lục Bảo', image: 'vr/assets/info-image/tien-ich-26.webp' },
  { id: 'info_ebv_186udj', title: '27. Biểu tượng dự án', image: 'vr/assets/info-image/tien-ich-27.webp' },
  { id: 'info_ebv_z90gu2', title: '29. Cây ánh sáng', image: 'vr/assets/info-image/tien-ich-29.webp' },
  { id: 'info_ebv_5eqsqa', title: '30. Sân bóng rổ', image: 'vr/assets/info-image/tien-ich-30.webp' },
  { id: 'info_ebv_km0gcy', title: '31. Vườn thể thao', image: 'vr/assets/info-image/tien-ich-31.webp' },
  { id: 'info_ebv_fs3qr2', title: '33. Vườn Lộc Thủy', image: 'vr/assets/info-image/tien-ich-33.webp' },
  { id: 'info_ebv_v44siv', title: '40. Tuyến phố đi bộ', image: 'vr/assets/info-image/tien-ich-40.webp' },
  // (Đã bỏ bản trùng info_ebv_jz44e7 — cùng ảnh tien-ich-40.webp; gốc có
  // 2 icon #40 nên infos gốc cũng có 2 mục, web mình chỉ giữ 1 để panel
  // khỏi hiện 2 chip giống nhau, sửa 2026-12-03.)
  { id: 'info_ebv_fr753z', title: '41. Cổng Bắc', image: 'vr/assets/info-image/tien-ich-41.webp' },
  { id: 'info_ebv_ac1kj5', title: '42. Cổng Nam', image: 'vr/assets/info-image/tien-ich-42.webp' },
  { id: 'info_ebv_o6nmpq', title: '43. Bãi đỗ xe số 1', image: 'vr/assets/info-image/tien-ich-43.webp' },
  { id: 'info_ebv_rtdij8', title: '44. Bãi đỗ xe số 2', image: 'vr/assets/info-image/tien-ich-44-v2.webp' },
  { id: 'info_ebv_8x3j45', title: '20. Vườn thiền', image: 'vr/assets/info-image/tien-ich-20.webp' },
  { id: 'info_ebv_vo7g27', title: '25. Café Booth', image: 'vr/assets/info-image/anh-minh-hoa.webp' },
  { id: 'info_ebv_jbxui0', title: '28. Vườn treo Nhiệt đới', image: 'vr/assets/info-image/anh-minh-hoa.webp' },
  { id: 'info_ebv_br8zqc', title: '32. Vườn Nhài Tây', image: 'vr/assets/info-image/anh-minh-hoa.webp' },
  { id: 'info_ebv_74l4zs', title: '34. Vườn Hoàng Lan', image: 'vr/assets/info-image/tien-ich-34.webp' },
  { id: 'info_ebv_3cshbm', title: '35. Vườn Trúc', image: 'vr/assets/info-image/tien-ich-35.webp' },
  { id: 'info_ebv_q79o2g', title: '36. Vườn Hoàng Yến', image: 'vr/assets/info-image/tien-ich-36.webp' },
  { id: 'info_ebv_ayeyh0', title: '37. Vườn Anh Đào', image: 'vr/assets/info-image/tien-ich-37.webp' },
  { id: 'info_ebv_mdc8k0', title: '38. Vườn Bằng Lăng', image: 'vr/assets/info-image/anh-minh-hoa.webp' },
  { id: 'info_ebv_3h7azy', title: '39. Vườn Sơn Thủy', image: 'vr/assets/info-image/tien-ich-39.webp' },
  { id: 'info_ebv_lx1pol', title: '45. Bãi đỗ xe số 3', image: 'vr/assets/info-image/tien-ich-45.webp' },
  { id: 'info_ebv_no22', title: '22. Điểm dừng thư giãn', image: 'vr/assets/info-image/tien-ich-22.webp' },
]

/** Mat bang / brochure (tu assets/real-estate-floorplan-info). */
export const VR_FLOORPLANS = [
  { id: 't1', label: 'Mặt bằng T1', file: 'vr/assets/real-estate-floorplan-info/brochure-T1.jpg' },
  { id: 't1a', label: 'Mặt bằng T1A', file: 'vr/assets/real-estate-floorplan-info/brochure-T1A.jpg' },
  { id: 't1b', label: 'Mặt bằng T1B', file: 'vr/assets/real-estate-floorplan-info/brochure-T1B.jpg' },
  { id: 't2', label: 'Mặt bằng T2', file: 'vr/assets/real-estate-floorplan-info/brochure-T2.jpg' },
  { id: 't2a', label: 'Mặt bằng T2A', file: 'vr/assets/real-estate-floorplan-info/brochure-T2A.jpg' },
  { id: 't3', label: 'Mặt bằng T3', file: 'vr/assets/real-estate-floorplan-info/brochure-T3.jpg' },
  { id: 't3a', label: 'Mặt bằng T3A', file: 'vr/assets/real-estate-floorplan-info/brochure-T3A.jpg' },
  { id: 't5', label: 'Mặt bằng T5', file: 'vr/assets/real-estate-floorplan-info/brochure-T5.jpg' },
  { id: 't5a', label: 'Mặt bằng T5A', file: 'vr/assets/real-estate-floorplan-info/brochure-T5A.jpg' },
  { id: 't5b', label: 'Mặt bằng T5B', file: 'vr/assets/real-estate-floorplan-info/brochure-T5B.jpg' },
  { id: 'lk05-1', label: 'LK05 — Liền kề 05', file: 'vr/assets/real-estate-floorplan-info/lk05-thu-vien-1-lien-ke-05.webp' },
  { id: 'lk05-2', label: 'LK05 — Vườn thể thao', file: 'vr/assets/real-estate-floorplan-info/lk05-thu-vien-2-vuon-the-thao.webp' },
  { id: 'lk05-3', label: 'LK05 — Sân bóng rổ', file: 'vr/assets/real-estate-floorplan-info/lk05-thu-vien-3-san-bong-ro.webp' },
  { id: 'lk05-4', label: 'LK05 — Công viên Hương Giang', file: 'vr/assets/real-estate-floorplan-info/lk05-thu-vien-4-cong-vien-huong-giang.webp' },
]

export const VR_MAP = 'vr/assets/real-estate-map-image/vi-tri-du-an-6000.webp'

export const VR_PROJECT_INFO = [
  { id: 'tong-quan', label: 'Tổng quan dự án', file: 'vr/assets/info-image/thong-tin-tong-quan-du-an.webp' },
  { id: '6-gia-tri', label: '6 giá trị độc bản', file: 'vr/assets/info-image/thong-tin-6-gia-tri.webp' },
  { id: 'anh-minh-hoa', label: 'Ảnh minh họa', file: 'vr/assets/info-image/anh-minh-hoa.webp' },
]
