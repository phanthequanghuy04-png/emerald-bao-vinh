import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LOT_OPTIONS, SITE, VISIT_NEED_OPTIONS } from '../data/content'
import { FieldError, SubmitButton } from './ui'
import { showToast } from '../lib/toast'

/**
 * Đặt lịch xem đất 2 bước (chỉ khi đã đăng nhập, không SMS):
 * bước 1 điền thông tin, bước 2 xác nhận lại rồi lưu vào tài khoản.
 * Nút submit có spinner + "Đang xử lý..." trong lúc chờ API (timeout 10s).
 */
export default function VisitBookingForm() {
  const { user, createVisit } = useAuth()
  const [step, setStep] = useState(1)
  const [need, setNeed] = useState<string>(VISIT_NEED_OPTIONS[1])
  const [customNeed, setCustomNeed] = useState('')
  const [lot, setLot] = useState<string>(LOT_OPTIONS[0])
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [msg, setMsg] = useState('')
  const [extras, setExtras] = useState<string[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  if (!user) {
    return (
      <div className="glass visit-login-note">
        <h3>Đặt lịch xem đất & booking</h3>
        <p>
          Chỉ tài khoản đã đăng nhập mới đặt lịch được — lịch lưu vào tài khoản của
          bạn, không gửi qua SMS.
        </p>
        <p className="muted">Vui lòng đăng nhập hoặc đăng ký để đặt lịch xem đất.</p>
        <Link to="/dang-nhap" className="btn-primary">
          Đăng nhập / Đăng ký →
        </Link>
      </div>
    )
  }

  if (done) {
    return (
      <div className="glass visit-done">
        <p className="big-check">✓</p>
        <h3>Thành công! Đặt lịch xem đất</h3>
        <p>
          Lịch của bạn đã lưu vào tài khoản — {SITE.contactName} sẽ gọi lại xác nhận
          qua {user.phone}.
        </p>
        <Link to="/profile/lich-xem-dat" className="btn-primary">
          Xem lịch của tôi →
        </Link>{' '}
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setDone(false)
            setStep(1)
          }}
        >
          Đặt thêm lịch khác
        </button>
      </div>
    )
  }

  const toggleExtra = (v: string) => {
    setExtras((prev) =>
      prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v],
    )
  }

  const handleSubmitStep1 = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (need === 'Khác — tự điền nhu cầu' && !customNeed.trim()) {
      setError('Vui lòng điền nhu cầu cụ thể của bạn.')
      return
    }
    if (!date) {
      setError('Vui lòng chọn ngày muốn xem dự án.')
      return
    }
    setStep(2)
  }

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const fullMsg = [msg.trim(), extras.length ? `Quan tâm thêm: ${extras.join(', ')}` : '']
        .filter(Boolean)
        .join('\n')
      await createVisit({
        need: need === 'Khác — tự điền nhu cầu' ? customNeed.trim() : need,
        lot,
        date,
        time: time || null,
        msg: fullMsg || null,
      })
      setDone(true)
      showToast('Đã lưu lịch xem đất vào tài khoản của bạn.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không lưu được lịch, vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="glass visit-form">
      <h3>Đặt lịch xem đất & booking</h3>
      <p className="muted">
        {step === 1 ? '1 · Điền thông tin' : '2 · Xác nhận lại'} — lịch lưu vào tài khoản,
        không gửi qua SMS.
      </p>
      {step === 1 ? (
        <form onSubmit={handleSubmitStep1}>
          <div className="form-2col">
            <label className="field">
              <span>Họ và tên *</span>
              <input type="text" value={user.name} disabled />
            </label>
            <label className="field">
              <span>Số điện thoại *</span>
              <input type="tel" value={user.phone} disabled />
              <small className="muted">
                {SITE.contactName} chỉ gọi lại vào số này để xác nhận giữ chỗ — không chia
                sẻ cho bên thứ ba.
              </small>
            </label>
            <label className="field">
              <span>Email</span>
              <input type="email" value={user.email ?? ''} disabled />
            </label>
            <label className="field">
              <span>Bạn cần hỗ trợ gì?</span>
              <select value={need} onChange={(e) => setNeed(e.target.value)}>
                {VISIT_NEED_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {need === 'Khác — tự điền nhu cầu' ? (
            <label className="field">
              <span>Nhu cầu cụ thể của bạn *</span>
              <input
                type="text"
                value={customNeed}
                onChange={(e) => setCustomNeed(e.target.value)}
                placeholder="VD: cần tư vấn hướng căn, lịch thanh toán..."
              />
            </label>
          ) : null}
          <div className="form-2col">
            <label className="field">
              <span>Lô / căn quan tâm</span>
              <select value={lot} onChange={(e) => setLot(e.target.value)}>
                {LOT_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Ngày muốn xem dự án *</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Giờ dự kiến</span>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </label>
          </div>
          <fieldset className="field">
            <legend>Anh/chị quan tâm thêm mục nào? (chạm để chọn nhiều mục)</legend>
            <div className="chip-row">
              {['Pháp lý & sổ hồng', 'Vay MB 70%', 'Mặt bằng tổng thể', 'Xem nhà mẫu T1'].map(
                (o) => (
                  <button
                    key={o}
                    type="button"
                    className={`chip${extras.includes(o) ? ' on' : ''}`}
                    aria-pressed={extras.includes(o)}
                    onClick={() => toggleExtra(o)}
                  >
                    {o}
                  </button>
                ),
              )}
            </div>
          </fieldset>
          <label className="field">
            <span>Nhu cầu thêm (không bắt buộc)</span>
            <textarea
              value={msg}
              maxLength={300}
              onChange={(e) => setMsg(e.target.value)}
              rows={3}
              placeholder="Ghi chú thêm cho Em Hà..."
            />
            <small className="muted">{msg.length} / 300 ký tự</small>
          </label>
          <FieldError message={error} />
          <SubmitButton loading={false}>Xác nhận đặt lịch →</SubmitButton>
        </form>
      ) : (
        <form onSubmit={handleConfirm}>
          <h4>Xác nhận nội dung đăng ký</h4>
          <p className="muted">Kiểm tra lại trước khi lưu vào tài khoản của bạn.</p>
          <dl className="summary">
            <div>
              <dt>Họ tên</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>Số điện thoại</dt>
              <dd>{user.phone}</dd>
            </div>
            <div>
              <dt>Nhu cầu</dt>
              <dd>{need === 'Khác — tự điền nhu cầu' ? customNeed : need}</dd>
            </div>
            <div>
              <dt>Lô quan tâm</dt>
              <dd>{lot}</dd>
            </div>
            <div>
              <dt>Ngày / giờ</dt>
              <dd>
                {date}
                {time ? ` · ${time}` : ''}
              </dd>
            </div>
            {msg || extras.length ? (
              <div>
                <dt>Ghi chú</dt>
                <dd>
                  {msg}
                  {extras.length ? ` (Quan tâm thêm: ${extras.join(', ')})` : ''}
                </dd>
              </div>
            ) : null}
          </dl>
          <FieldError message={error} />
          <div className="form-actions">
            <button type="button" className="btn-ghost" onClick={() => setStep(1)}>
              ← Sửa lại
            </button>
            <SubmitButton loading={loading}>Xác nhận & lưu lịch →</SubmitButton>
          </div>
        </form>
      )}
      <p className="muted small">
        Hotline tư vấn ({SITE.contactName}):{' '}
        <a href={SITE.hotlineTel}>{SITE.hotline}</a> · Facebook:{' '}
        <a href={SITE.facebook} target="_blank" rel="noreferrer">
          {SITE.facebookName}
        </a>
      </p>
    </div>
  )
}
