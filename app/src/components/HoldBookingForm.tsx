import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { SITE } from '../data/content'
import { formatVnd } from '../lib/format'
import { FieldError, SubmitButton } from './ui'
import { showToast } from '../lib/toast'

/**
 * Booking giữ chỗ 50 triệu, chiết khấu 2% — không phải bảng giá, không
 * hiển thị giá căn. Chỉ chuyển khoản sau khi Em Hà xác nhận bằng văn bản.
 */
export default function HoldBookingForm({
  lotCode,
  onDone,
}: {
  lotCode: string
  onDone?: () => void
}) {
  const { user, createBooking } = useAuth()
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [code, setCode] = useState('')

  if (!user) {
    return (
      <div className="glass">
        <p>Vui lòng đăng nhập để giữ chỗ lô {lotCode}.</p>
        <Link to="/dang-nhap" className="btn-primary">
          Đăng nhập / Đăng ký →
        </Link>
      </div>
    )
  }

  if (code) {
    return (
      <div className="glass">
        <p className="big-check">✓</p>
        <h3>Đã gửi yêu cầu giữ chỗ lô {lotCode}</h3>
        <p>
          Mã booking: <strong>{code}</strong> · Cọc giữ chỗ{' '}
          <strong>{formatVnd(SITE.bookingAmount)}</strong> · Chiết khấu{' '}
          <strong>{SITE.bookingDiscountPercent}%</strong>.
        </p>
        <p className="muted">
          {SITE.contactName} sẽ gọi lại xác nhận bằng văn bản (thời hạn giữ chỗ, điều
          kiện hoàn/chuyển) trước khi bạn chuyển khoản. Chỉ chuyển vào tài khoản đã
          xác nhận, giữ chứng từ.
        </p>
        <button type="button" className="btn-ghost" onClick={onDone}>
          Đóng
        </button>
      </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const booking = await createBooking(lotCode, note.trim() || null)
      setCode(booking.code)
      showToast(`Đã gửi yêu cầu giữ chỗ lô ${lotCode}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không gửi được yêu cầu, vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className="glass hold-form" onSubmit={handleSubmit}>
      <h3>
        Giữ chỗ lô {lotCode} — {formatVnd(SITE.bookingAmount)}
      </h3>
      <p className="muted">
        Giữ 1 vị trí GĐ1 + chiết khấu {SITE.bookingDiscountPercent}% + ưu tiên chọn vị
        trí đẹp. Giá căn hỏi qua {SITE.contactName} ({SITE.hotline}).
      </p>
      <ol className="steps-note">
        <li>Chọn lô, kiểm tra còn trống qua {SITE.hotline}.</li>
        <li>Xác nhận bằng văn bản: 50 triệu, thời hạn giữ chỗ, điều kiện hoàn/chuyển.</li>
        <li>Chỉ chuyển vào tài khoản đã xác nhận, giữ chứng từ.</li>
      </ol>
      <label className="field">
        <span>Ghi chú (không bắt buộc)</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder="VD: muốn xem lô trước khi giữ chỗ..."
        />
      </label>
      <FieldError message={error} />
      <SubmitButton loading={loading}>Gửi yêu cầu giữ chỗ →</SubmitButton>
    </form>
  )
}
