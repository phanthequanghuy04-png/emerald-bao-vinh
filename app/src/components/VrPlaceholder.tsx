import { vrPlaceholderName, vrPlaceholderNum } from '../lib/vrTourData'

/**
 * Placeholder thiết kế thay khung đen "Ảnh minh họa" (file gốc
 * anh-minh-hoa.webp: nền đen chữ trắng — nội dung gốc của dự án, không
 * phải lỗi tải ảnh; tour gốc cũng dùng khung đen đó cho 5 mục này).
 * Đặc tả theo báo cáo nghiên cứu §12(d): div gradient teal nhạt + số
 * tiện ích lớn #0F766E + tên + dòng "Hình ảnh đang cập nhật". KHÔNG bịa
 * ảnh thật, KHÔNG dùng khung đen ở bất kỳ chỗ nào. Dùng ở: ảnh lớn
 * trong panel Tiện ích, thumbnail trong lưới, Lightbox khi bấm icon
 * tiện ích trong pano, panel Thông tin dự án.
 * - variant "large": ảnh lớn (panel Tiện ích / Thông tin dự án).
 * - variant "thumb": thumbnail trong lưới (số 28px, tên 11px một dòng,
 *   ẩn dòng "đang cập nhật").
 * - variant "lightbox": ảnh lớn trong Lightbox.
 * Mục chung "Ảnh minh họa" (không có số): hiện icon ảnh SVG teal thay số.
 */
export default function VrImagePlaceholder({
  title,
  variant = 'large',
}: {
  title: string
  variant?: 'large' | 'thumb' | 'lightbox'
}) {
  const num = vrPlaceholderNum(title)
  const name = vrPlaceholderName(title)
  return (
    <div
      className={`vr-ph vr-ph-${variant}`}
      role="img"
      aria-label={`${title} — Hình ảnh đang cập nhật`}
    >
      <span className="vr-ph-deco" aria-hidden="true" />
      {num ? (
        <span className="vr-ph-num" aria-hidden="true">
          {num}
        </span>
      ) : (
        <span className="vr-ph-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <circle cx="9" cy="9" r="2" />
            <path d="m21 15-4.5-4.5L6 21" />
          </svg>
        </span>
      )}
      <span className="vr-ph-name">{name}</span>
      <span className="vr-ph-note">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
        Hình ảnh đang cập nhật
      </span>
    </div>
  )
}
