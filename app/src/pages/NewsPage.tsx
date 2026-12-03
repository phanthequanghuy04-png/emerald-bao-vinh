import NewsSection from '../components/NewsSection'
import PageTop from '../components/PageTop'
import { useUi } from '../context/UiContext'

/**
 * Trang Tin tức — đủ 8 bài báo về Emerald Bao Vinh.
 * Route: /tin-tuc. Trang này KHÔNG thêm vào lưới 8 thẻ "Chọn nội dung cần
 * xem" (giữ đúng demo) — tới được qua nút "Xem tất cả tin tức" ở mục
 * trang chủ. Tiêu đề dùng i18n để chế độ EN hiển thị đúng (khác bản chuẩn
 * bị hardcode tiếng Việt).
 */
export default function NewsPage() {
  const { t } = useUi()
  return (
    <main id="main" className="page">
      <PageTop
        kicker={t('newsKicker')}
        title={t('newsTitle')}
        sub={t('newsSub')}
        current="/tin-tuc"
      />
      <section className="section">
        <NewsSection />
      </section>
    </main>
  )
}
