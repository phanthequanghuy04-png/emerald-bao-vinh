import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { EXPLORE_CARDS } from '../data/content'
import { useUi } from '../context/UiContext'

/** Tiêu đề ngắn từng trang (khớp ExploreNav) — dùng cho crumb + page-switch. */
const TITLE_KEYS: Record<string, string> = {
  '/vi-tri': 'expLoc',
  '/quy-can': 'expLots',
  '/chinh-sach': 'expPolicy',
  '/nha-mau-t1': 'expT1',
  '/hinh-anh-thuc-te': 'expPhotos',
  '/phoi-canh-3d': 'exp3d',
  '/phap-ly-tien-do': 'expLegal',
  '/kien-thuc-lien-he': 'expContact',
  '/tin-tuc': 'newsTitle',
  '/vr360': 'vrTitle',
}

/** Cụm demo in đậm trong lead trang Phối cảnh 3D. */
const BOLD_PHRASE = 'không phải ảnh thực tế'

/**
 * Lead dạng rich text: nhận ReactNode nên trang con có thể truyền <b>…</b>.
 * Nếu sub là chuỗi thuần có chứa cụm "không phải ảnh thực tế" (trang Phối
 * cảnh 3D) thì tự in đậm cụm đó đúng demo, không cần trang con sửa gì thêm.
 */
function renderLead(sub: ReactNode): ReactNode {
  if (typeof sub !== 'string' || !sub.includes(BOLD_PHRASE)) return sub
  const parts = sub.split(BOLD_PHRASE)
  return parts.map((part, i) =>
    i === parts.length - 1 ? (
      <span key={i}>{part}</span>
    ) : (
      <span key={i}>
        {part}
        <b>{BOLD_PHRASE}</b>
      </span>
    ),
  )
}

/**
 * Đầu trang con theo demo: page-crumb (tên trang) + nav chữ page-switch
 * (glass, "Khám phá dự án:" + 8 link chữ) + sec-head (kicker + h2 + lead).
 * KHÔNG render 8 thẻ ảnh ExploreNav ở đầu trang con nữa.
 *
 * Ngoại lệ — trang Pháp lý & Tiến độ: demo đặt kicker/h2/lead ở CỘT TRÁI
 * của `.grid2`, cạnh `legal-list`, chứ không đặt phía trên list. PageTop
 * không thể đặt head vào trong grid2 của LegalPage, nên LegalPage truyền
 * `showHead={false}` để chỉ render crumb + page-switch, rồi tự render head
 * riêng trong cột trái (xem ghi chú trong báo cáo Agent B).
 */
export default function PageTop({
  kicker,
  title,
  sub,
  current,
  showHead = true,
}: {
  kicker: string
  title: string
  sub?: ReactNode
  current: string
  showHead?: boolean
}) {
  const { t } = useUi()
  const crumb = t(TITLE_KEYS[current] ?? 'expLoc')
  return (
    <>
      <div className="wrap page-crumb">
        <b>{crumb}</b>
      </div>
      <div className="wrap">
        <nav className="page-switch glass" aria-label="Chuyển nhanh giữa các nội dung dự án">
          <span className="ps-label">{t('exploreSwitchLabel')}</span>
          {EXPLORE_CARDS.map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className={card.to === current ? 'active' : undefined}
              aria-current={card.to === current ? 'page' : undefined}
            >
              {t(TITLE_KEYS[card.to] ?? 'expLoc')}
            </Link>
          ))}
        </nav>
      </div>
      {showHead ? (
        <div className="wrap">
          <div className="sec-head reveal page-top-head">
            <div className="kicker">{kicker}</div>
            <h2>{title}</h2>
            {sub ? <p className="lead">{renderLead(sub)}</p> : null}
          </div>
        </div>
      ) : null}
    </>
  )
}
