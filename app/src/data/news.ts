/**
 * Tin tức về Emerald Bao Vinh — tổng hợp từ mục "KẾT NỐI VỚI EMERALD BAO VINH"
 * trên web chính thức https://www.emeraldbaovinh.vn/ (kiểm chứng 03/12/2026).
 *
 * LƯU Ý QUAN TRỌNG VỀ NGUỒN:
 * - Web chính thức KHÔNG có trang tin tức riêng (/tin-tuc, /news đều 404) —
 *   chỉ là 1 landing page trích dẫn lại bài báo bên ngoài. Vì vậy `url` là
 *   URL bài gốc trên báo (Nhân Dân, CafeF, VnEconomy, Thanh Niên, Huế Ngày
 *   Nay), KHÔNG phải emeraldbaovinh.vn.
 * - Tiêu đề hiển thị theo đúng tiêu đề trên trang chủ web chính thức; tiêu
 *   đề gốc của bài báo (khi trang chủ diễn đạt lại) ghi trong `originalTitle`.
 * - Sapo là tóm tắt 1–2 câu, KHÔNG copy toàn văn bài viết.
 * - Thứ tự trong mảng: ngày đăng mới → cũ.
 * - Bài "Ký kết đối tác phân phối": đã xác minh bằng trình duyệt thật
 *   (03/12/2026) — thẻ này trên trang chủ trỏ tới bài Dân trí đăng
 *   07/07/2026 09:00, khác bài "Xác lập hệ thống phân phối" 06/07/2026.
 * - Ngày bài Nhân Dân chưa xác minh chính xác (chỉ suy luận ~13/09/2026)
 *   nên hiển thị "09/2026".
 */

export interface NewsArticle {
  id: string
  /** Tiêu đề hiển thị (theo trang chủ web chính thức). */
  title: string
  /** Tiêu đề gốc của bài báo (chỉ ghi khi khác tiêu đề hiển thị). */
  originalTitle?: string
  /** Tên báo đăng. */
  source: string
  /** Ngày đăng hiển thị, dạng dd/mm/yyyy (riêng bài Nhân Dân: "09/2026"). */
  date: string
  /** Ngày đăng ISO (yyyy-mm-dd; riêng bài Nhân Dân: "2026-09"). */
  dateISO: string
  /** URL bài gốc trên báo — mở tab mới. */
  url: string
  /** Ảnh thumbnail local, dạng 'images/news/news-0X.webp'. */
  thumb: string
  /** Đoạn mở đầu ngắn (sapo tóm tắt). */
  excerpt: string
  /** Ngày diễn ra sự kiện (khi khác ngày đăng bài). */
  eventDate?: string
}

export const NEWS_ARTICLES: NewsArticle[] = [
  {
    id: 'khai-truong-vp-ban-hang',
    title:
      'Emerald Bao Vinh khai trương Văn phòng bán hàng, công bố chính thức nhận booking',
    source: 'CafeF',
    date: '10/11/2026',
    dateISO: '2026-11-10',
    url: 'https://cafef.vn/emerald-bao-vinh-khai-truong-van-phong-ban-hang-cong-bo-chinh-thuc-nhan-booking-18826111019564161.chn',
    thumb: 'images/news/news-02.webp',
    excerpt:
      'Giỏ hàng đầu tiên chính thức ra mắt thị trường, giá từ 3,x tỷ đồng cùng ưu đãi booking sớm 2% dành cho 20 khách hàng tiên phong; sáng 7/11/2026, Văn phòng Bán hàng Emerald Bao Vinh chính thức khai trương tại TP. Huế.',
    eventDate: '07/11/2026',
  },
  {
    id: 'chung-nhan-vres',
    title:
      'Emerald Bao Vinh – 1 trong 2 dự án đầu tiên tại Huế đạt chứng nhận VRES',
    originalTitle:
      'Đạt chứng nhận VRES, Emerald Bao Vinh đánh dấu mốc mới trên hành trình kiến tạo chuẩn mực',
    source: 'Huế Ngày Nay',
    date: '16/09/2026',
    dateISO: '2026-09-16',
    url: 'https://huengaynay.vn/kinh-te/dat-chung-nhan-vres-emerald-bao-vinh-danh-dau-moc-moi-tren-hanh-trinh-kien-tao-chuan-muc-169791.html',
    thumb: 'images/news/news-07.webp',
    excerpt:
      'Emerald Bao Vinh và Ecogarden là 2 dự án đầu tiên tại Huế được trao chứng nhận VRES — Bộ Tiêu chuẩn Dự án Bất động sản Chuẩn mực Việt Nam — ghi nhận nỗ lực kiến tạo dự án phát triển bài bản, hướng đến chất lượng sống và giá trị bền vững.',
    eventDate: '12/09/2026',
  },
  {
    id: 'hue-bien-loi-the-rieng',
    title:
      'TP. Huế biến lợi thế riêng thành giá trị cho thị trường bất động sản',
    originalTitle:
      'Biến lợi thế riêng thành giá trị cho thị trường bất động sản',
    source: 'VnEconomy',
    date: '14/09/2026',
    dateISO: '2026-09-14',
    url: 'https://vneconomy.vn/tp-hue-bien-loi-the-rieng-thanh-gia-tri-cho-thi-truong-bat-dong-san.htm',
    thumb: 'images/news/news-03.webp',
    excerpt:
      'Thị trường bất động sản Huế bước vào giai đoạn phát triển mới khi nguồn cung, nhu cầu và dòng vốn cùng chuyển động; bài toán là chuyển hóa lợi thế di sản, văn hóa, cảnh quan, hạ tầng thành giá trị thực.',
  },
  {
    id: 'ban-cau-chuyen-khac-biet',
    title:
      'Thị trường bất động sản Huế: Bán câu chuyện khác biệt chẳng nơi nào có được',
    source: 'Thanh Niên',
    date: '12/09/2026',
    dateISO: '2026-09-12',
    url: 'https://thanhnien.vn/thi-truong-bat-dong-san-hue-ban-cau-chuyen-khac-biet-chang-noi-nao-co-duoc-18526091216151466.htm',
    thumb: 'images/news/news-04.webp',
    excerpt:
      'Với lợi thế thành phố cố đô di sản trực thuộc Trung ương, bất động sản Huế có nhiều tiềm năng và dư địa; ngày 12/9, VARS tổ chức hội thảo "Huế – Từ kinh đô di sản đến động lực mới của dòng vốn đầu tư" nhằm kích hoạt thị trường.',
  },
  {
    id: 'nhan-dien-du-dia',
    title:
      'Nhận diện dư địa cho chu kỳ phát triển mới của thị trường bất động sản Huế',
    source: 'Nhân Dân',
    date: '09/2026',
    dateISO: '2026-09',
    url: 'https://nhandan.vn/nhan-dien-du-dia-cho-chu-ky-phat-trien-moi-cua-thi-truong-bat-dong-san-hue-post988274.html',
    thumb: 'images/news/news-01.webp',
    excerpt:
      'Hội Môi giới Bất động sản Việt Nam (VARS) tổ chức hội thảo "Huế – Từ Kinh đô di sản đến động lực mới của dòng vốn đầu tư", bàn cách phát triển đúng lợi thế của thị trường bất động sản Huế để thu hút dòng vốn dài hạn.',
  },
  {
    id: 'vien-ngoc-di-san',
    title: 'Viên ngọc di sản bờ bắc bừng sáng nhờ quy hoạch',
    source: 'CafeF',
    date: '14/07/2026',
    dateISO: '2026-07-14',
    url: 'https://cafef.vn/vien-ngoc-di-san-bo-bac-bung-sang-nho-quy-hoach-188260714153354628.chn',
    thumb: 'images/news/news-08.webp',
    excerpt:
      'Sự giao thoa giữa bảo tồn giá trị di sản trăm năm và chiến lược phát triển hạ tầng đồng bộ đang mở ra chương mới cho phố cổ Bao Vinh và toàn khu vực phường Hóa Châu.',
  },
  {
    id: 'xac-lap-he-thong-phan-phoi',
    title:
      'Emerald Bao Vinh chính thức xác lập hệ thống phân phối, chuẩn bị ra mắt thị trường',
    source: 'Huế Ngày Nay',
    date: '06/07/2026',
    dateISO: '2026-07-06',
    url: 'https://huengaynay.vn/kinh-te/emerald-bao-vinh-chinh-thuc-xac-lap-he-thong-phan-phoi-chuan-bi-ra-mat-thi-truong-167422.html',
    thumb: 'images/news/news-05.webp',
    excerpt:
      'Chiều 2/7/2026, Công ty CP Bất động sản Max Thăng Long tổ chức Lễ Công bố Đại lý phân phối chính thức dự án Emerald Bao Vinh, với sự tham dự của liên danh chủ đầu tư Phúc Thịnh – Tân Bảo Thành cùng các đơn vị phân phối.',
    eventDate: '02/07/2026',
  },
  {
    id: 'ky-ket-doi-tac-phan-phoi',
    title:
      'Emerald Bao Vinh ký kết đối tác phân phối, chuẩn bị ra mắt thị trường',
    source: 'Dân trí',
    date: '07/07/2026',
    dateISO: '2026-07-07',
    // Đã xác minh bằng trình duyệt thật (03/12/2026): thẻ này trên trang chủ
    // emeraldbaovinh.vn trỏ tới bài Dân trí đăng 07/07/2026 09:00.
    url: 'https://dantri.com.vn/bat-dong-san/emerald-bao-vinh-ky-ket-doi-tac-phan-phoi-chuan-bi-ra-mat-thi-truong-20260707071031105.htm',
    thumb: 'images/news/news-05.webp',
    excerpt:
      'Trong khuôn khổ lễ công bố, Max Thăng Long đã ký kết và công bố 4 đại lý chiến lược — ProHouzing Huế, HT Real, IRIC Group và Fuji Miền Trung — chính thức xác lập hệ thống phân phối để chuẩn bị ra mắt thị trường.',
    eventDate: '02/07/2026',
  },
]
