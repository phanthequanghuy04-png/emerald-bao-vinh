/**
 * Nội dung thật của Emerald Bao Vinh — trích từ web tĩnh v22
 * (/tmp/ebv-index.html) và thông tin Huy đã chốt.
 *
 * QUY TẮC: KHÔNG hiển thị giá từng lô ở bất cứ đâu. Lô đất chỉ hiện mã
 * lô, diện tích, số tầng, hướng, trạng thái + nút liên hệ Em Hà để hỏi giá.
 * Máy tính vay: ô nhập giá căn ĐỂ TRỐNG, khách tự nhập.
 */
import type { LotStatus } from '../lib/api'

export const SITE = {
  name: 'Emerald Bao Vinh',
  hotline: '0935 059 036',
  hotlineTel: 'tel:0935059036',
  hotlineDigits: '0935059036',
  contactName: 'Em Hà',
  facebook: 'https://www.facebook.com/sting.dau.969',
  facebookName: 'sting.dau.969',
  address: 'Hóa Châu, TP Huế',
  street: 'Nguyễn Văn Linh – Đặng Tất',
  ward: 'Hương An, Hóa Châu, TP Huế',
  lat: 16.4935683,
  lng: 107.5731535,
  bookingAmount: 50_000_000,
  bookingDiscountPercent: 2,
  loanMaxPercent: 70,
  landArea: '133–158 m²',
  landAreaT1: '133–148 m²',
  buildArea: 256.07,
  floors: 3,
  bedrooms: 4,
  bathrooms: 4,
  frontRoad: '13,5 m',
  mainRoad: '36 m',
} as const

export const MAPS_PIN_URL =
  'https://www.google.com/maps/search/?api=1&query=16.4935683%2C107.5731535'
export const MAPS_DIRECTIONS_URL =
  'https://www.google.com/maps/dir/?api=1&destination=16.4935683%2C107.5731535&travelmode=driving'
export const MAPS_EMBED_URL =
  'https://www.google.com/maps?q=16.4935683,107.5731535&output=embed'

export const LOT_STATUS_LABEL: Record<LotStatus, string> = {
  available: 'Còn trống',
  reserved: 'Giữ chỗ',
  sold: 'Đã bán',
  updating: 'Đang cập nhật',
}

export const VISIT_STATUS_LABEL: Record<string, string> = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  cancelled: 'Đã hủy',
}

export const BOOKING_STATUS_LABEL: Record<string, string> = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  cancelled: 'Đã hủy',
  completed: 'Hoàn tất',
}

export const NEED_OPTIONS = [
  'Để ở',
  'Đầu tư',
  'Cho thuê',
] as const

export const VISIT_NEED_OPTIONS = [
  'Giữ chỗ / booking 50 triệu',
  'Đặt lịch xem đất',
  'Tư vấn căn T1 (LK05 / LK13)',
  'Bảng giá từng căn',
  'Pháp lý & sổ hồng',
  'Vay MB 70%',
  'Mặt bằng tổng thể',
  'Xem nhà mẫu T1',
  'Chính sách bán hàng',
  'Vị trí & liên kết vùng',
  'Tiện ích nội khu',
  'Khác — tự điền nhu cầu',
] as const

export const LOT_OPTIONS = ['Chưa chọn lô cụ thể', 'LK05', 'LK13', 'Căn T1 khác'] as const

/** 8 thẻ "Chọn nội dung cần xem" — dùng ở trang chủ + đầu mỗi trang con. */
export interface ExploreCard {
  to: string
  titleVi: string
  titleEn: string
  descVi: string
  image: string
}

export const EXPLORE_CARDS: ExploreCard[] = [
  {
    to: '/vi-tri',
    titleVi: 'Vị trí',
    titleEn: 'Location',
    descVi: 'Hóa Châu · Nguyễn Văn Linh – Đặng Tất · liên kết vùng',
    image: 'images/map-overview.webp',
  },
  {
    to: '/quy-can',
    titleVi: 'Quỹ căn',
    titleEn: 'Available lots',
    descVi: 'LK05 / LK13 · lọc, so sánh, giữ chỗ 50 triệu',
    image: 'images/render-3d.webp',
  },
  {
    to: '/chinh-sach',
    titleVi: 'Chính sách + Vay',
    titleEn: 'Policy & loan',
    descVi: 'Booking 50 triệu · CK 2% · vay MB 70%',
    image: 'images/model-books-coffee.webp',
  },
  {
    to: '/nha-mau-t1',
    titleVi: 'Nhà mẫu T1',
    titleEn: 'Model house T1',
    descVi: '7m × 19m · 256,07 m² sàn · mặt bằng 3 tầng',
    image: 'images/floorplan-t1.webp',
  },
  {
    to: '/hinh-anh-thuc-te',
    titleVi: 'Hình ảnh thực tế',
    titleEn: 'Real photos',
    descVi: 'Flycam hạ tầng đã hoàn thiện tại dự án',
    image: 'images/flycam-angle.webp',
  },
  {
    to: '/phoi-canh-3d',
    titleVi: 'Phối cảnh 3D',
    titleEn: '3D renders',
    descVi: 'Mô hình sa bàn & phối cảnh khi hoàn thiện',
    image: 'images/render-riverside.webp',
  },
  {
    to: '/phap-ly-tien-do',
    titleVi: 'Pháp lý & Tiến độ',
    titleEn: 'Legal & progress',
    descVi: 'Giấy phép, sổ hồng, hạ tầng nghiệm thu 100%',
    image: 'images/flycam-top.webp',
  },
  {
    to: '/kien-thuc-lien-he',
    titleVi: 'Kiến thức & Liên hệ',
    titleEn: 'Guides & contact',
    descVi: 'Kinh nghiệm mua đất · đăng ký tư vấn Em Hà',
    image: 'images/model-overview.webp',
  },
]

export interface Destination {
  name: string
  minutes: number
  group: 'under5' | '6to10' | '11to15' | 'other'
}

export const DESTINATIONS: Destination[] = [
  { name: 'Trường Tiểu học Số 1 Hương Vinh', minutes: 2, group: 'under5' },
  { name: 'Trường THPT Hương Vinh', minutes: 2, group: 'under5' },
  { name: 'Phố Cổ Bao Vinh', minutes: 2, group: 'under5' },
  { name: 'Bệnh viện Quân Y 268', minutes: 3, group: 'under5' },
  { name: 'Chợ Hương Sơ', minutes: 3, group: 'under5' },
  { name: 'Chợ Đầu Mối Hải Sản Bãi Dâu', minutes: 5, group: 'under5' },
  { name: 'Chợ Đầu Mối Trái Cây', minutes: 5, group: 'under5' },
  { name: 'Chợ Đầu Mối Phú Hậu', minutes: 5, group: 'under5' },
  { name: 'Chùa Vọng Trì', minutes: 5, group: 'under5' },
  { name: 'Bến Xe Phía Bắc Huế', minutes: 7, group: '6to10' },
  { name: 'Bệnh Viện Y học cổ truyền TP. Huế', minutes: 7, group: '6to10' },
  { name: 'Trường Đại học Nông Lâm', minutes: 7, group: '6to10' },
  { name: 'Trường Đại học Nghệ Thuật', minutes: 7, group: '6to10' },
  { name: 'Trường THPT Nguyễn Huệ', minutes: 9, group: '6to10' },
  { name: 'Di Tích Nhà Lưu Niệm Bác Hồ', minutes: 9, group: '6to10' },
  { name: 'Bảo Tàng Đại Tướng Nguyễn Chí Thanh', minutes: 10, group: '6to10' },
  { name: 'Bảo Tàng Cổ Vật Cung Đình', minutes: 10, group: '6to10' },
  { name: 'Làng Hoa Giấy Thanh Tiên', minutes: 10, group: '6to10' },
  { name: 'Hoàng Thành Huế', minutes: 10, group: '6to10' },
  { name: 'Bảo Tàng Cổ vật Cung đình', minutes: 11, group: '11to15' },
  { name: 'Trung tâm Bảo Tồn Di tích cố đô Huế', minutes: 11, group: '11to15' },
  { name: 'Chợ Đông Ba', minutes: 12, group: '11to15' },
  { name: 'Công viên Trịnh Công Sơn', minutes: 13, group: '11to15' },
  { name: 'Ngọ Môn', minutes: 14, group: '11to15' },
  { name: 'Bảo Tàng Hồ Chí Minh', minutes: 15, group: '11to15' },
  { name: 'UBND TP. Huế', minutes: 15, group: '11to15' },
  { name: 'Trung Tâm TP. Huế', minutes: 15, group: '11to15' },
  { name: 'Nhà hát Sông Hương', minutes: 15, group: '11to15' },
  { name: 'Bệnh viện Trung ương – Bệnh viện Quốc tế Huế', minutes: 15, group: '11to15' },
  { name: 'Trường THPT Chuyên Quốc Học Huế', minutes: 15, group: '11to15' },
  { name: 'Ga Huế', minutes: 15, group: '11to15' },
  { name: 'Rừng Rú Chá', minutes: 22, group: 'other' },
  { name: 'Bãi Biển Thuận An', minutes: 30, group: 'other' },
  { name: 'Đầm Phá Tam Giang', minutes: 39, group: 'other' },
  { name: 'Cảng Hàng Không Quốc Tế Phú Bài', minutes: 45, group: 'other' },
]

export const AMENITIES = [
  'Công viên cây xanh',
  'Hồ bơi & clubhouse',
  'Đường dạo bộ, chạy bộ',
  'Sân thể thao ngoài trời',
  'Khu vui chơi trẻ em',
  'Khu tập luyện ngoài trời',
  'Vườn hoa, cảnh quan',
  'An ninh, hạ tầng đồng bộ',
] as const

export const FAQ = [
  {
    q: 'Booking 50 triệu được gì?',
    a: 'Giữ 1 vị trí GĐ1 + chiết khấu 2% + ưu tiên chọn vị trí đẹp.',
  },
  {
    q: 'Giá & diện tích?',
    a: 'Đất 133–158 m² · Sàn 256 m² · 3 tầng, 4PN/4WC. Giá theo mã căn: gọi hotline 0935 059 036 (Em Hà).',
  },
  {
    q: 'Vay được bao nhiêu?',
    a: 'MB bảo lãnh, vay tới 70% — MB thẩm định hồ sơ & lãi suất.',
  },
  {
    q: 'Pháp lý thế nào?',
    a: 'Đủ điều kiện bán · GPXD toàn dự án · Sổ hồng riêng · Hạ tầng nghiệm thu 100%.',
  },
  {
    q: 'Dự án ở đâu?',
    a: 'Hóa Châu, trục 36m Nguyễn Văn Linh – Đặng Tất, TP Huế.',
  },
] as const

export interface GalleryItem {
  src: string
  title: string
  desc: string
  kind: 'model' | 'render'
  alt: string
}

export const GALLERY_3D: GalleryItem[] = [
  { src: 'images/model-maison-blanche.webp', title: 'Mô hình phố — Maison Blanche', desc: 'Phố thương mại trên sa bàn.', kind: 'model', alt: 'Hình minh họa — Mô hình phố Emerald Bao Vinh với Maison Blanche Restaurant, Hương Giang, Chinese Cuisine' },
  { src: 'images/model-overview.webp', title: 'Mô hình toàn khu', desc: 'Sa bàn tại nhà mẫu.', kind: 'model', alt: 'Hình minh họa — Mô hình toàn khu Emerald Bao Vinh, logo EMERALD BAO VINH tại nhà mẫu' },
  { src: 'images/model-street.webp', title: 'Mô hình đường nội khu', desc: 'Đường thẳng, cây xanh hai bên.', kind: 'model', alt: 'Hình minh họa — Mô hình đường nội khu và dãy nhà phố Emerald Bao Vinh' },
  { src: 'images/model-street-logo.webp', title: 'Mô hình dãy nhà phố', desc: 'Cận cảnh nhà liền kề trên sa bàn.', kind: 'model', alt: 'Hình minh họa — Mô hình dãy nhà phố Emerald Bao Vinh, logo EMERALD BAO VINH phía sau' },
  { src: 'images/model-books-coffee.webp', title: 'Mô hình phố thương mại', desc: 'Shophouse · Books & Coffee · SEN Spa.', kind: 'model', alt: 'Hình minh họa — Mô hình phố thương mại BOOKS and COFFEE, SEN Spa Emerald Bao Vinh' },
  { src: 'images/model-maison-2.webp', title: 'Mô hình Maison Blanche', desc: 'Nhà hàng & dãy nhà phố góc phố.', kind: 'model', alt: 'Hình minh họa — Mô hình Maison Blanche Restaurant và dãy nhà phố Emerald Bao Vinh' },
  { src: 'images/render-night-pool.webp', title: 'Phối cảnh buổi tối', desc: 'Nhà phố & hồ bơi — hình minh họa.', kind: 'render', alt: 'Hình minh họa — Phối cảnh 3D buổi tối dãy nhà phố và hồ bơi Emerald Bao Vinh' },
  { src: 'images/render-3d.webp', title: 'Phối cảnh từ trên cao', desc: 'Sân bóng & hồ bơi — hình minh họa.', kind: 'render', alt: 'Hình minh họa — Phối cảnh 3D từ trên cao dãy nhà, sân bóng và hồ bơi Emerald Bao Vinh' },
  { src: 'images/render-riverside.webp', title: 'Phối cảnh toàn khu ven sông', desc: 'Shophouse, công viên, mặt nước.', kind: 'render', alt: 'Hình minh họa — Phối cảnh 3D toàn khu ven sông, dãy shophouse và sân bóng Emerald Bao Vinh' },
  { src: 'images/render-street-sunset.webp', title: 'Phối cảnh đường nội khu lúc hoàng hôn', desc: 'Nhà phố 3 tầng lúc hoàng hôn.', kind: 'render', alt: 'Hình minh họa — Phối cảnh 3D đường nội khu lúc hoàng hôn, dãy nhà phố 3 tầng Emerald Bao Vinh' },
]

export const FLYCAM = [
  {
    src: 'images/flycam-angle.webp',
    title: 'Flycam góc nghiêng — toàn khu',
    desc: 'Đường mới, đã phân lô, giữa khu dân cư hiện hữu.',
    alt: 'Ảnh flycam thực tế góc nghiêng toàn khu Emerald Bao Vinh: đường nhựa mới, vỉa hè cây xanh, các lô đất đã phân lô, xung quanh là ruộng xanh và khu dân cư hiện hữu',
  },
  {
    src: 'images/flycam-top.webp',
    title: 'Flycam từ trên xuống — ô bàn cờ',
    desc: 'Đường và lô đất rõ theo quy hoạch, sẵn sàng xây dựng.',
    alt: 'Ảnh flycam thực tế nhìn thẳng từ trên xuống toàn khu Emerald Bao Vinh: đường nội khu và các lô đất đã phân lô, phía trên là sông và khu dân cư, bên phải có sân bóng và nhà mái đỏ',
  },
] as const
