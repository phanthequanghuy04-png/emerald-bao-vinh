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
  exploreTitle: { vi: 'Chọn nội dung cần xem', en: 'Choose what to explore' },
  exploreSub: { vi: 'Khám phá dự án', en: 'Explore the project' },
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
