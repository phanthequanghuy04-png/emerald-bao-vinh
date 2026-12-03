/** Ngôn ngữ giao diện: VI mặc định, lưu lựa chọn vào localStorage. */
export type Lang = 'vi' | 'en'

export const LANG_KEY = 'ebv_lang'

export function getInitialLang(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'vi'
  } catch {
    return 'vi'
  }
}

type Dict = Record<string, { vi: string; en: string }>

const DICT: Dict = {
  home: { vi: 'Trang chủ', en: 'Home' },
  location: { vi: 'Vị trí', en: 'Location' },
  lots: { vi: 'Quỹ căn', en: 'Lots' },
  policy: { vi: 'Chính sách + Vay', en: 'Policy & Loan' },
  houseT1: { vi: 'Nhà mẫu T1', en: 'Model house T1' },
  realPhotos: { vi: 'Hình ảnh thực tế', en: 'Real photos' },
  renders3d: { vi: 'Phối cảnh 3D', en: '3D renders' },
  legal: { vi: 'Pháp lý & Tiến độ', en: 'Legal & progress' },
  knowledge: { vi: 'Kiến thức & Liên hệ', en: 'Guides & contact' },
  navOverview: { vi: 'Tổng quan', en: 'Overview' },
  navPricing: { vi: 'Bảng giá', en: 'Price list' },
  navT1: { vi: 'Căn T1', en: 'T1 house' },
  navPolicy: { vi: 'Chính sách & Vay', en: 'Policy & Loan' },
  navLegal: { vi: 'Pháp lý', en: 'Legal' },
  navPhotos: { vi: 'Ảnh thực tế', en: 'Real photos' },
  loginRegister: { vi: 'Đăng ký / Đăng nhập', en: 'Sign up / Log in' },
  login: { vi: 'Đăng nhập', en: 'Log in' },
  register: { vi: 'Đăng ký', en: 'Sign up' },
  logout: { vi: 'Đăng xuất', en: 'Log out' },
  myAccount: { vi: 'Tài khoản', en: 'Account' },
  myInfo: { vi: 'Thông tin của tôi', en: 'My information' },
  myVisits: { vi: 'Lịch xem đất của tôi', en: 'My site visits' },
  changePassword: { vi: 'Đổi mật khẩu', en: 'Change password' },
  adminArea: { vi: 'Admin', en: 'Admin' },
  backHome: { vi: '← Quay lại trang chủ', en: '← Back to home' },
  processing: { vi: 'Đang xử lý...', en: 'Processing...' },
  bookVisit: { vi: 'Đặt lịch xem đất', en: 'Book a site visit' },
  holdLot: { vi: 'Giữ chỗ 50 triệu', en: 'Hold with 50M VND' },
  callHa: { vi: 'Liên hệ Em Hà 0935 059 036 để hỏi giá', en: 'Call Ms. Ha 0935 059 036 for price' },
  exploreTitle: { vi: 'Chọn nội dung cần xem', en: 'Choose what to view' },
  exploreSub: { vi: 'Khám phá dự án', en: 'Explore the project' },
  exploreSwitchLabel: { vi: 'Khám phá dự án:', en: 'Explore the project:' },
  tickerTag: { vi: 'Ưu đãi GĐ1', en: 'Phase 1 offer' },
  heroBadge: { vi: 'CHÍNH THỨC MỞ BÁN', en: 'NOW OPEN FOR SALE' },
  heroH1: { vi: 'Nhận Booking', en: 'Now Booking' },
  heroSub: { vi: 'Dự án Emerald Bao Vinh', en: 'Emerald Bao Vinh Project' },
  heroDesc: {
    vi: 'Nhà phố 3 tầng · Hóa Châu, Bắc TP Huế · Đang mở bán GĐ1.',
    en: '3-storey townhouses · Hoa Chau, North Hue City · Phase 1 now selling.',
  },
  hlDeed: { vi: 'Giá chưa tới', en: 'Price under' },
  hlDeedValue: { vi: '4 TỶ', en: 'VND 4 billion' },
  hlRaw: { vi: 'Nhà thô', en: 'Raw-finished house' },
  hlFloors: { vi: '3 tầng', en: '3 floors' },
  hlArea: { vi: 'Diện tích', en: 'Land area' },
  hlAreaValue: { vi: '133 m²', en: '133 m²' },
  hlBank: { vi: 'Ngân hàng hỗ trợ', en: 'Bank financing' },
  hlBankValue: { vi: '70%', en: '70%' },
  featLoc: { vi: 'Vị trí đắc địa', en: 'Prime location' },
  featLocB: { vi: 'phía Bắc TP Huế', en: 'in North Hue City' },
  featInfra: { vi: 'Hạ tầng', en: 'Infrastructure' },
  featInfraB: { vi: 'hoàn thiện', en: 'fully completed' },
  featRes: { vi: 'Khu dân cư', en: 'Residential area' },
  featResB: { vi: 'hiện hữu, sầm uất', en: 'established & vibrant' },
  featLeg: { vi: 'Pháp lý', en: 'Legal status' },
  featLegB: { vi: 'rõ ràng', en: 'clear & transparent' },
  stLocB: { vi: 'Vị trí đắc địa', en: 'Prime location' },
  stLocS: { vi: 'Phía Bắc TP Huế · Hóa Châu', en: 'North Hue City · Hoa Chau' },
  stInfraB: { vi: 'Hạ tầng', en: 'Infrastructure' },
  stInfraS: { vi: 'Hoàn thiện', en: 'Fully completed' },
  stResB: { vi: 'Khu dân cư', en: 'Residential area' },
  stResS: { vi: 'Hiện hữu, sầm uất', en: 'Established & vibrant' },
  stLegB: { vi: 'Pháp lý', en: 'Legal status' },
  stLegS: { vi: 'Rõ ràng', en: 'Clear & transparent' },
  ovKicker: { vi: 'Tổng quan dự án', en: 'Project overview' },
  ovTitle: { vi: 'Vì sao Emerald Bao Vinh đáng chọn?', en: 'Why choose Emerald Bao Vinh?' },
  ovCard1T: { vi: 'Mặt tiền trục 36m', en: '36m main-road frontage' },
  ovCard1D: { vi: 'Nguyễn Văn Linh – Đặng Tất, Hóa Châu.', en: 'Nguyen Van Linh – Dang Tat, Hoa Chau.' },
  ovCard2T: { vi: 'Booking 50 triệu — CK 2%', en: '50M VND booking — 2% discount' },
  ovCard2D: { vi: 'Giữ vị trí đẹp ngay từ GĐ1.', en: 'Hold a prime spot from Phase 1.' },
  ovCard3T: { vi: 'MB bảo lãnh — vay 70%', en: 'MB guarantee — 70% loan' },
  ovCard3D: { vi: 'Vốn ban đầu chỉ từ ~30%.', en: 'Just ~30% upfront.' },
  prodKicker: { vi: 'Thông tin sản phẩm', en: 'Product details' },
  amenKicker: { vi: 'Tiện ích nội khu', en: 'On-site amenities' },
  amenTitle: { vi: 'Hơn 45 tiện ích nội khu', en: 'Over 45 on-site amenities' },
  expLoc: { vi: 'Vị trí', en: 'Location' },
  expLots: { vi: 'Quỹ căn', en: 'Available lots' },
  expPolicy: { vi: 'Chính sách bán hàng', en: 'Sales policy' },
  expT1: { vi: 'Nhà mẫu T1', en: 'T1 show house' },
  expPhotos: { vi: 'Hình ảnh thực tế', en: 'Real photos' },
  exp3d: { vi: 'Phối cảnh 3D', en: '3D renders' },
  expLegal: { vi: 'Pháp lý & Tiến độ', en: 'Legal & Progress' },
  expContact: { vi: 'Kiến thức & Liên hệ', en: 'Guides & Contact' },
  expDescLoc: {
    vi: 'Hóa Châu · Nguyễn Văn Linh – Đặng Tất · liên kết vùng',
    en: 'Hoa Chau · Nguyen Van Linh – Dang Tat · regional links',
  },
  expDescLots: {
    vi: 'LK05 / LK13 · lọc, so sánh, giữ chỗ 50 triệu',
    en: 'LK05 / LK13 · filter, compare, hold with 50M VND',
  },
  expDescPolicy: {
    vi: 'Booking 50 triệu · CK 2% · vay MB 70%',
    en: '50M VND booking · 2% discount · MB loan up to 70%',
  },
  expDescT1: {
    vi: '7m × 19m · 256,07 m² sàn · mặt bằng 3 tầng',
    en: '7m × 19m · 256.07 m² floor area · 3-storey floor plans',
  },
  expDescPhotos: {
    vi: 'Flycam hạ tầng đã hoàn thiện tại dự án',
    en: 'Drone footage of the completed infrastructure',
  },
  expDesc3d: {
    vi: 'Mô hình sa bàn & phối cảnh khi hoàn thiện',
    en: 'Scale models & renders of the finished project',
  },
  expDescLegal: {
    vi: 'Giấy phép, sổ hồng, hạ tầng nghiệm thu 100%',
    en: 'Permits, pink books, 100% inspected infrastructure',
  },
  expDescContact: {
    vi: 'Kinh nghiệm mua đất · đăng ký tư vấn Em Hà',
    en: 'Land-buying guides · book a consultation with Ms. Ha',
  },
  ctaLots: { vi: 'Xem bảng giá', en: 'View price list' },
  ftQuick: { vi: 'Thông tin nhanh', en: 'Quick info' },
  ftContact: { vi: 'Liên hệ & vị trí', en: 'Contact & location' },
  search: { vi: 'Tìm kiếm', en: 'Search' },
  all: { vi: 'Tất cả', en: 'All' },
  status: { vi: 'Trạng thái', en: 'Status' },
  confirm: { vi: 'Xác nhận', en: 'Confirm' },
  cancel: { vi: 'Hủy', en: 'Cancel' },
  save: { vi: 'Lưu', en: 'Save' },
  edit: { vi: 'Sửa', en: 'Edit' },
  delete: { vi: 'Xóa', en: 'Delete' },
  close: { vi: 'Đóng', en: 'Close' },
  back: { vi: '← Quay lại', en: '← Back' },
  next: { vi: 'Tiếp tục →', en: 'Continue →' },
  exportCsv: { vi: '⬇ Xuất CSV', en: '⬇ Export CSV' },
  loading: { vi: 'Đang tải...', en: 'Loading...' },
  noData: { vi: 'Chưa có dữ liệu.', en: 'No data yet.' },
  darkMode: { vi: 'Chế độ tối', en: 'Dark mode' },
  lightMode: { vi: 'Chế độ sáng', en: 'Light mode' },
  hotline: { vi: 'Hotline', en: 'Hotline' },
}

export function translate(lang: Lang, key: string): string {
  const entry = DICT[key]
  if (!entry) return key
  return entry[lang]
}
