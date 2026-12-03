import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { SITE } from '../data/content'
import { formatVnd } from '../lib/format'
import { FieldError, SubmitButton } from './ui'
import { showToast } from '../lib/toast'

/**
 * Giữ chỗ 50 triệu, chiết khấu 2% — theo đúng form "Đặt lịch xem đất &
 * booking" + hộp "Giữ chỗ an toàn — 3 bước" của demo v22:
 * - Thẻ .form-card, form .reg, nhãn .flabel, cổng .book-gate khi chưa đăng nhập.
 * - Tiêu đề "Giữ chỗ lô LK05 — 50 triệu" (demo ghi "50 triệu", không ghi
 *   "50.000.000 đ" ở tiêu đề); số tiền đầy đủ chỉ hiện ở chi tiết sau khi gửi.
 * - Ô chọn lô LK05 / LK13 (như ô "Lô / căn quan tâm" của demo) + ghi chú 300 ký tự.
 * - Luồng giữ nguyên: phải đăng nhập, gửi POST /api/bookings, mã booking lưu
 *   vào tài khoản và hiện ở "Booking giữ chỗ của tôi" (Profile) + trang Admin.
 * - KHÔNG hiển thị giá lô, không bảng giá.
 */
const LOT_CHOICES = ['LK05', 'LK13'] as const

export default function HoldBookingForm({
  lotCode,
  onDone,
}: {
  lotCode: string
  onDone?: () => void
}) {
  const { user, createBooking } = useAuth()
  const [lot, setLot] = useState<string>(lotCode)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [code, setCode] = useState('')

  // Đổi lô ở nút ngoài (LK05 ↔ LK13) thì form theo lô mới, reset trạng thái.
  useEffect(() => {
    setLot(lotCode)
    setNote('')
    setError('')
    setCode('')
  }, [lotCode])

  if (!user) {
    return (
      <div className="form-card">
        <h3 style={{ fontSize: 22 }}>Giữ chỗ lô {lotCode} — 50 triệu</h3>
        <p className="card-line">
          Giữ 1 vị trí GĐ1 + chiết khấu {SITE.bookingDiscountPercent}% + ưu tiên chọn
          vị trí đẹp. Chỉ tài khoản đã đăng nhập mới giữ chỗ được — yêu cầu lưu vào
          tài khoản của bạn, không gửi qua SMS.
        </p>
        <div className="book-gate">
          <div className="bg-ic" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          </div>
          <b>Vui lòng đăng nhập hoặc đăng ký để giữ chỗ</b>
          <p>
            Form giữ chỗ chỉ hiện với tài khoản đã đăng nhập. Đăng nhập xong, yêu cầu
            giữ chỗ của bạn sẽ lưu vào tài khoản, không gửi qua SMS.
          </p>
          <Link to="/dang-nhap" className="btn">
            Đăng nhập / Đăng ký →
          </Link>
        </div>
      </div>
    )
  }

  if (code) {
    return (
      <div className="form-card" style={{ textAlign: 'center' }}>
        <div className="done-check" aria-hidden="true">
          ✓
        </div>
        <h3 style={{ fontSize: 21 }}>Đã gửi yêu cầu giữ chỗ lô {lot}</h3>
        <p>
          Mã booking: <strong>{code}</strong> · Cọc giữ chỗ{' '}
          <strong>{formatVnd(SITE.bookingAmount)}</strong> · Chiết khấu{' '}
          <strong>{SITE.bookingDiscountPercent}%</strong>.
        </p>
        <p className="card-line">
          {SITE.contactName} sẽ gọi lại xác nhận bằng văn bản (thời hạn giữ chỗ, điều
          kiện hoàn/chuyển) trước khi bạn chuyển khoản. Chỉ chuyển vào tài khoản đã
          xác nhận, giữ chứng từ.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link to="/profile/lich-xem-dat" className="btn">
            Xem booking của tôi →
          </Link>
          <button type="button" className="btn btn-outline" onClick={onDone}>
            Đóng
          </button>
        </div>
      </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const booking = await createBooking(lot, note.trim() || null)
      setCode(booking.code)
      showToast(`Đã gửi yêu cầu giữ chỗ lô ${lot}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không gửi được yêu cầu, vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="form-card">
      <h3 style={{ fontSize: 22 }}>Giữ chỗ lô {lot} — 50 triệu</h3>
      <p className="card-line">
        Giữ 1 vị trí GĐ1 + chiết khấu {SITE.bookingDiscountPercent}% + ưu tiên chọn vị
        trí đẹp. Giá căn hỏi qua {SITE.contactName} ({SITE.hotline}).
      </p>
      <div className="glass note-box">
        <h3 style={{ fontSize: 18 }}>Giữ chỗ an toàn — 3 bước</h3>
        <ul>
          <li>
            <b>1:</b> Chọn LK05 / LK13, kiểm tra còn trống qua <b>{SITE.hotline}</b>.
          </li>
          <li>
            <b>2:</b> Xác nhận bằng văn bản: 50 triệu, thời hạn giữ chỗ, điều kiện
            hoàn/chuyển.
          </li>
          <li>
            <b>3:</b> Chỉ chuyển vào tài khoản đã xác nhận, giữ chứng từ.
          </li>
        </ul>
      </div>
      <form className="reg" onSubmit={handleSubmit} noValidate>
        <label className="flabel" htmlFor="holdLot">
          Lô / căn quan tâm
        </label>
        <select id="holdLot" value={lot} onChange={(e) => setLot(e.target.value)}>
          {LOT_CHOICES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
        <label className="flabel" htmlFor="holdMsg">
          Ghi chú{' '}
          <span style={{ fontWeight: 500, color: 'var(--muted)' }}>(không bắt buộc)</span>
        </label>
        <textarea
          id="holdMsg"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={300}
          placeholder="VD: muốn xem lô trước khi giữ chỗ..."
        />
        <div className="char-count" aria-live="polite">
          {note.length} / 300 ký tự
        </div>
        <FieldError message={error} />
        <SubmitButton loading={loading}>Gửi yêu cầu giữ chỗ →</SubmitButton>
      </form>
      <p style={{ fontSize: 13, color: 'var(--muted)', margin: '14px 0 0' }}>
        Hotline tư vấn ({SITE.contactName}):{' '}
        <a href={SITE.hotlineTel} style={{ fontWeight: 800, color: 'var(--green-dark)' }}>
          {SITE.hotline}
        </a>{' '}
        · Facebook:{' '}
        <a
          href={SITE.facebook}
          target="_blank"
          rel="noreferrer"
          style={{ fontWeight: 800, color: 'var(--green-dark)' }}
        >
          {SITE.facebookName}
        </a>
      </p>
    </div>
  )
}
