import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import QRCode from 'qrcode'
import { useAuth } from '../context/AuthContext'
import { LOT_OPTIONS, SITE, VISIT_NEED_OPTIONS } from '../data/content'
import { FieldError, SubmitButton } from './ui'
import { showToast } from '../lib/toast'

/**
 * Nhãn "Bạn cần hỗ trợ gì?" hiển thị đúng demo v22 (12 lựa chọn, xem
 * VISIT_NEED_OPTIONS), nhưng 3 nhãn KHÔNG khớp chuỗi backend v2 kiểm tra
 * (server/src/app.js VISIT_NEEDS) nên gửi lên bị 400 "Nhu cầu hỗ trợ không
 * hợp lệ" — lỗi người dùng báo ở bước 3 (dù đã chọn đúng trên form):
 * - 'Giữ chỗ / booking 50 triệu' (demo) -> 'Giữ chỗ/booking 50 triệu' (backend)
 * - 'Tư vấn căn T1 (LK05 / LK13)' -> 'Tư vấn căn T1'
 * - 'Khác — tự điền nhu cầu' -> 'Khác' (+ need_other = nội dung tự điền)
 * Các lựa chọn còn lại trùng khớp, gửi nguyên. Không sửa được server/ nên map
 * ở đây lúc gửi; bảng tóm tắt bước 2 vẫn hiện nhãn demo đã chọn. Muốn đổi
 * nhãn hiển thị theo backend thì sửa VISIT_NEED_OPTIONS + bỏ map này.
 */
const NEED_TO_API: Record<string, string> = {
  'Giữ chỗ / booking 50 triệu': 'Giữ chỗ/booking 50 triệu',
  'Tư vấn căn T1 (LK05 / LK13)': 'Tư vấn căn T1',
  'Khác — tự điền nhu cầu': 'Khác',
}
const CUSTOM_NEED_LABEL = 'Khác — tự điền nhu cầu'

/**
 * Đặt lịch xem đất 2 bước (chỉ khi đã đăng nhập, không SMS):
 * bước 1 điền thông tin, bước 2 xác nhận lại rồi lưu vào tài khoản.
 * Chỉ báo 3 bước theo demo — bước 3 "Lưu vào tài khoản" là trạng thái hiển thị.
 * Nút submit có spinner + "Đang xử lý..." trong lúc chờ API (timeout 10s).
 */
export default function VisitBookingForm() {
  const { user, createVisit } = useAuth()
  // Mở form từ thẻ lô ở trang Quỹ căn: nút "Giữ chỗ LK05/LK13" điều hướng tới
  // đây kèm router state { lot, need } để chọn sẵn lô + nhu cầu giữ chỗ.
  // (Khối giữ chỗ riêng trên trang Quỹ căn đã bỏ theo ý Huy 2026-12-03;
  // state không hợp lệ thì rơi về mặc định như cũ.)
  const location = useLocation()
  const navState = (location.state ?? {}) as { lot?: string; need?: string }
  const pick = (options: readonly string[], value: string | undefined, fallback: string) =>
    value !== undefined && options.includes(value) ? value : fallback
  const initialNeed = pick(VISIT_NEED_OPTIONS, navState.need, VISIT_NEED_OPTIONS[0])
  const initialLot = pick(LOT_OPTIONS, navState.lot, LOT_OPTIONS[0])
  const [step, setStep] = useState(1)
  const [need, setNeed] = useState<string>(initialNeed)
  const [customNeed, setCustomNeed] = useState('')
  const [lot, setLot] = useState<string>(initialLot)
  const [date, setDate] = useState('')
  // Ngày hôm nay theo giờ Việt Nam, định dạng YYYY-MM-DD cho input date —
  // chặn chọn ngày quá khứ ở phía client (backend vốn đã chặn).
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
  const [time, setTime] = useState('')
  const [msg, setMsg] = useState('')
  const [extras, setExtras] = useState<string[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  // Mã QR Zalo thật (demo sinh bằng qrcodejs; React dùng gói `qrcode`).
  const [qrZalo, setQrZalo] = useState('')
  useEffect(() => {
    let alive = true
    QRCode.toDataURL(`https://zalo.me/${SITE.hotlineDigits}`, { width: 176, margin: 0 })
      .then((url) => {
        if (alive) setQrZalo(url)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  if (!user) {
    return (
      <div className="form-card reveal-scale">
        <h3 style={{ fontSize: 22 }}>Đặt lịch xem đất &amp; booking</h3>
        <p className="card-line">
          Chỉ tài khoản đã đăng nhập mới đặt lịch được — lịch lưu vào tài khoản của
          bạn, không gửi qua SMS.
        </p>
        <div className="book-gate" id="bookGate">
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
          <b>Vui lòng đăng nhập hoặc đăng ký để đặt lịch xem đất</b>
          <p>
            Form đặt lịch chỉ hiện với tài khoản đã đăng nhập. Đăng nhập xong, họ tên,
            số điện thoại và email của bạn sẽ được điền sẵn — lịch lưu vào tài khoản,
            không gửi qua SMS.
          </p>
          <Link to="/dang-nhap" className="btn" id="bookGateBtn">
            Đăng nhập / Đăng ký →
          </Link>
        </div>
      </div>
    )
  }

  if (done) {
    return (
      <div className="form-card visit-done">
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
    if (need === CUSTOM_NEED_LABEL && !customNeed.trim()) {
      setError('Vui lòng điền nhu cầu cụ thể của bạn.')
      return
    }
    if (need === CUSTOM_NEED_LABEL && customNeed.trim().length > 200) {
      setError('Nội dung "Khác" tối đa 200 ký tự.')
      return
    }
    if (need === 'Đặt lịch xem đất' && !date) {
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
        // Gửi giá trị backend v2 kiểm tra (NEED_TO_API) + nội dung "Khác"
        // qua need_other — xem ghi chú ở NEED_TO_API phía trên.
        need: NEED_TO_API[need] ?? need,
        need_other: need === CUSTOM_NEED_LABEL ? customNeed.trim() : null,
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
    <div className="form-card reveal-scale">
      <h3 style={{ fontSize: 22 }}>Đặt lịch xem đất &amp; booking</h3>
      <p className="card-line">
        Chỉ tài khoản đã đăng nhập mới đặt lịch được — lịch lưu vào tài khoản của bạn,
        không gửi qua SMS.
      </p>
      <div className="form-steps" id="formSteps" aria-label="Tiến trình đăng ký">
        <div className="done" data-step="1">
          1 · Điền thông tin
        </div>
        <div className={step === 2 ? 'done' : undefined} data-step="2">
          2 · Xác nhận lại
        </div>
        <div data-step="3">3 · Lưu vào tài khoản</div>
      </div>
      {step === 1 ? (
        <form className="reg" id="regForm" onSubmit={handleSubmitStep1} noValidate>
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
          {need === CUSTOM_NEED_LABEL ? (
            <label className="field">
              <span>Nhu cầu cụ thể của bạn *</span>
              <input
                type="text"
                value={customNeed}
                maxLength={200}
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
              <span>Ngày muốn xem dự án</span>
              <input
                type="date"
                value={date}
                min={today}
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
              placeholder="Mã căn quan tâm, thời gian xem nhà..."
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
              <dd>{need === CUSTOM_NEED_LABEL ? customNeed : need}</dd>
            </div>
            <div>
              <dt>Lô quan tâm</dt>
              <dd>{lot}</dd>
            </div>
            <div>
              <dt>Ngày / giờ</dt>
              <dd>
                {date || 'Chưa chọn ngày'}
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
            <SubmitButton loading={loading}>Xác nhận &amp; lưu lịch →</SubmitButton>
          </div>
        </form>
      )}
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
      <div className="qr-block">
        <div className="qr-box" id="qrZalo" aria-label="Mã QR mở Zalo 0935 059 036">
          {qrZalo ? (
            <img src={qrZalo} alt="Mã QR mở Zalo 0935 059 036" width={88} height={88} />
          ) : (
            <a
              href={`https://zalo.me/${SITE.hotlineDigits}`}
              target="_blank"
              rel="noreferrer"
              style={{ fontWeight: 800, color: '#0A554C', fontSize: 13, textAlign: 'center' }}
            >
              Mở Zalo / {SITE.hotline}
            </a>
          )}
        </div>
        <div>
          <b>Quét để chat Zalo — 0935 059 036</b>
          <span>
            Hoặc bấm{' '}
            <a
              href={`https://zalo.me/${SITE.hotlineDigits}`}
              target="_blank"
              rel="noreferrer"
              style={{ fontWeight: 800, color: '#0A554C' }}
            >
              mở Zalo
            </a>
            .
          </span>
        </div>
      </div>
    </div>
  )
}
