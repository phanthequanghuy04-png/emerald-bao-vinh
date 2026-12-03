import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { NEED_OPTIONS, SITE } from '../data/content'
import { FieldError, PasswordField, SubmitButton } from '../components/ui'
import { formatDate } from '../lib/format'

type Tab = 'login' | 'register'
type LoginMode = 'email' | 'phone'

/** Thang độ mạnh mật khẩu theo demo v22 (Lucian 404): thang 0–4.
 *  Quy tắc tính điểm: ≥6 ký tự, ≥10 ký tự, chữ hoa, chữ số, ký tự đặc
 *  biệt — KHÔNG tính chữ thường vào điểm (chữ thường chỉ hiện trong
 *  danh sách yêu cầu). */
function demoPasswordScore(pw: string): number {
  let s = 0
  if (pw.length >= 6) s += 1
  if (pw.length >= 10) s += 1
  if (/[A-ZÀ-Ỹ]/.test(pw)) s += 1
  if (/\d/.test(pw)) s += 1
  if (/[^A-Za-zÀ-ỹ0-9]/.test(pw)) s += 1
  return Math.min(4, s)
}

const PW_STRENGTH_NAMES = ['—', 'Yếu', 'Trung bình', 'Mạnh', 'Rất mạnh']
const PW_STRENGTH_COLORS = ['#B91C1C', '#B91C1C', '#D97706', '#0F766E', '#0A554C']

function DemoStrengthBar({ password }: { password: string }) {
  if (!password) return null
  const score = demoPasswordScore(password)
  const reqs = [
    { key: 'len', ok: password.length >= 6, text: 'Ít nhất 6 ký tự' },
    { key: 'upper', ok: /[A-ZÀ-Ỹ]/.test(password), text: 'Có chữ hoa (A–Z)' },
    { key: 'lower', ok: /[a-zà-ỹ]/.test(password), text: 'Có chữ thường (a–z)' },
    { key: 'digit', ok: /\d/.test(password), text: 'Có chữ số (0–9)' },
    { key: 'special', ok: /[^A-Za-zÀ-ỹ0-9]/.test(password), text: 'Có ký tự đặc biệt (!@#$…)' },
  ]
  return (
    <>
      <div className="pw-meter" aria-hidden="true">
        <i
          style={{ width: `${score * 25}%`, background: PW_STRENGTH_COLORS[score] }}
        />
      </div>
      <span className="pw-strength">Độ mạnh mật khẩu: {PW_STRENGTH_NAMES[score]}</span>
      <ul className="pw-reqs" aria-label="Yêu cầu mật khẩu">
        {reqs.map((r) => (
          <li key={r.key} data-req={r.key} className={r.ok ? 'met' : ''}>
            {r.text}
          </li>
        ))}
      </ul>
    </>
  )
}

/** Các lựa chọn lô/căn quan tâm theo demo: chỉ 3 lựa chọn. */
const REGISTER_LOT_OPTIONS = ['Chưa chọn', 'LK05', 'LK13'] as const

/**
 * Đăng nhập / Đăng ký kiểu Lucian — landing page riêng căn giữa màn hình
 * (không modal): tab Đăng nhập / Đăng ký, lỗi hiện ngay dưới từng ô,
 * mật khẩu có nút hiện/ẩn + thanh độ mạnh, đăng ký 3 bước.
 * Ô đăng nhập chấp nhận cả email và SĐT/tên đăng nhập — chỉ kiểm tra
 * định dạng email khi chuỗi có '@' (Lucian 403).
 * Đăng nhập/đăng ký xong về homepage (cả user lẫn admin).
 * Email đăng ký BẮT BUỘC (giữ theo quyết định đã chốt, demo là không bắt buộc).
 */
export default function AuthPage() {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('login')
  const [loading, setLoading] = useState(false)
  const [formError, setFormError] = useState('')

  // --- Đăng nhập ---
  const [loginMode, setLoginMode] = useState<LoginMode>('email')
  const [identifier, setIdentifier] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginErrors, setLoginErrors] = useState<{ identifier?: string; password?: string }>({})

  // --- Đăng ký ---
  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')
  const [dob, setDob] = useState('')
  const [need, setNeed] = useState<string>(NEED_OPTIONS[0])
  const [lot, setLot] = useState<string>('Chưa chọn')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [agree, setAgree] = useState(false)
  const [regErrors, setRegErrors] = useState<Record<string, string>>({})
  const [regDone, setRegDone] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    const errors: typeof loginErrors = {}
    const idn = identifier.trim()
    if (!idn) errors.identifier = 'Vui lòng nhập email hoặc số điện thoại / tên đăng nhập.'
    else if (idn.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(idn)) {
      errors.identifier = 'Email không hợp lệ.'
    }
    if (!loginPassword) errors.password = 'Vui lòng nhập mật khẩu.'
    setLoginErrors(errors)
    if (Object.keys(errors).length) return
    setLoading(true)
    setFormError('')
    try {
      await login(idn, loginPassword)
      navigate('/')
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Đăng nhập thất bại, vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  const validateStep1 = (): boolean => {
    const errors: Record<string, string> = {}
    if (!name.trim()) errors.name = 'Vui lòng nhập họ tên.'
    const cleanPhone = phone.replace(/[\s-]/g, '')
    if (!/^\d{10}$/.test(cleanPhone)) errors.phone = 'Số điện thoại phải có đúng 10 chữ số.'
    if (!email.trim()) errors.email = 'Vui lòng nhập email.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Email không hợp lệ.'
    }
    setRegErrors(errors)
    return Object.keys(errors).length === 0
  }

  const validateStep2 = (): boolean => {
    const errors: Record<string, string> = {}
    if (password.length < 6) errors.password = 'Mật khẩu phải có ít nhất 6 ký tự.'
    if (confirm !== password) errors.confirm = 'Mật khẩu nhập lại chưa khớp.'
    if (!agree) errors.agree = 'Vui lòng đồng ý với điều khoản sử dụng.'
    setRegErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setFormError('')
    try {
      await register({
        name: name.trim(),
        phone: phone.replace(/[\s-]/g, ''),
        email: email.trim().toLowerCase(),
        password,
        confirm_password: confirm,
        terms_accepted: agree,
        address: address.trim() || null,
        dob: dob || null,
        need,
        lot: lot === 'Chưa chọn' ? null : lot,
      })
      setRegDone(true)
      window.setTimeout(() => navigate('/'), 1200)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Đăng ký thất bại, vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main id="main" className="auth-page">
      <div className="wrap">
        <div className="auth-gate-note" id="authGateNote" role="alert" hidden>
          Vui lòng đăng nhập hoặc đăng ký để đặt lịch xem đất
        </div>
        <div className="sec-head">
          <div className="kicker">Tài khoản khách hàng</div>
          <h2>Đăng ký / Đăng nhập</h2>
          <p className="lead">
            Có tài khoản để đặt lịch xem đất — lịch được lưu vào tài khoản của bạn và gửi
            tới quản trị viên xác nhận, không qua SMS.
          </p>
        </div>
        <div className="form-card auth-card auth-page-card">
          <div className="auth-panel-head">
            <h3 id="authSheetTitle">Chào mừng bạn 👋</h3>
            <Link to="/" className="auth-back-link">
              ← Quay lại
            </Link>
          </div>
          <div className="seg auth-seg" role="tablist" aria-label="Chọn đăng nhập hoặc đăng ký">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'login'}
              className={tab === 'login' ? 'active' : ''}
              onClick={() => {
                setTab('login')
                setFormError('')
              }}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'register'}
              className={tab === 'register' ? 'active' : ''}
              onClick={() => {
                setTab('register')
                setFormError('')
              }}
            >
              Đăng ký
            </button>
          </div>

          {tab === 'login' ? (
            <form className="reg" onSubmit={handleLogin} noValidate>
              <div className="li-modes" role="tablist" aria-label="Chọn cách đăng nhập">
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginMode === 'email'}
                  className={loginMode === 'email' ? 'active' : ''}
                  onClick={() => setLoginMode('email')}
                >
                  Đăng nhập bằng Email
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginMode === 'phone'}
                  className={loginMode === 'phone' ? 'active' : ''}
                  onClick={() => setLoginMode('phone')}
                >
                  Số điện thoại
                </button>
              </div>
              {loginMode === 'email' ? (
                <>
                  <label className="flabel" htmlFor="login-id">
                    Email hoặc tên đăng nhập
                  </label>
                  <input
                    id="login-id"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Ví dụ: ten@gmail.com hoặc admin"
                    autoComplete="username"
                    aria-invalid={Boolean(loginErrors.identifier)}
                  />
                </>
              ) : (
                <>
                  <label className="flabel" htmlFor="login-id">
                    Số điện thoại hoặc tên đăng nhập
                  </label>
                  <input
                    id="login-id"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Ví dụ: 09xx xxx xxx hoặc admin"
                    autoComplete="username"
                    aria-invalid={Boolean(loginErrors.identifier)}
                  />
                </>
              )}
              <FieldError message={loginErrors.identifier} />
              <PasswordField
                id="login-password"
                label="Mật khẩu"
                value={loginPassword}
                onChange={setLoginPassword}
                placeholder="Nhập mật khẩu"
                error={loginErrors.password}
                autoComplete="current-password"
              />
              <FieldError message={formError} />
              <SubmitButton loading={loading} className="w-full">
                Đăng nhập
              </SubmitButton>
              <p className="auth-note">
                Chưa có tài khoản?{' '}
                <button
                  type="button"
                  className="linklike"
                  onClick={() => setTab('register')}
                >
                  Đăng ký ngay
                </button>
              </p>
            </form>
          ) : regDone ? (
            <div style={{ textAlign: 'center', padding: '10px 0 4px' }}>
              <div className="done-check" aria-hidden="true">
                ✓
              </div>
              <h4 style={{ fontSize: 19, margin: '0 0 6px' }}>Hoàn tất!</h4>
              <p className="card-line" style={{ margin: 0 }}>
                Tài khoản của bạn đã sẵn sàng để đặt lịch xem đất.
              </p>
            </div>
          ) : (
            <form
              className="reg"
              onSubmit={(e) => {
                e.preventDefault()
                if (step === 1) {
                  if (validateStep1()) setStep(2)
                } else if (step === 2) {
                  if (validateStep2()) setStep(3)
                } else {
                  void handleRegister(e)
                }
              }}
              noValidate
            >
              <div className="form-steps" aria-label="Tiến trình đăng ký tài khoản">
                <div className={step >= 1 ? 'done' : ''}>1 · Thông tin</div>
                <div className={step >= 2 ? 'done' : ''}>2 · Mật khẩu</div>
                <div className={step >= 3 ? 'done' : ''}>3 · Hoàn tất</div>
              </div>

              {step === 1 ? (
                <>
                  <label className="flabel" htmlFor="reg-name">
                    Họ và tên *
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ví dụ: Nguyễn Văn A"
                    autoComplete="name"
                    aria-invalid={Boolean(regErrors.name)}
                  />
                  <FieldError message={regErrors.name} />
                  <label className="flabel" htmlFor="reg-phone">
                    Số điện thoại *{' '}
                    <span style={{ fontWeight: 500, color: 'var(--muted)' }}>
                      (dùng làm tên đăng nhập)
                    </span>
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Ví dụ: 09xx xxx xxx"
                    autoComplete="tel"
                    inputMode="tel"
                    aria-invalid={Boolean(regErrors.phone)}
                  />
                  <FieldError message={regErrors.phone} />
                  <label className="flabel" htmlFor="reg-email">
                    Email *
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Ví dụ: ten@gmail.com"
                    autoComplete="email"
                    aria-invalid={Boolean(regErrors.email)}
                  />
                  <FieldError message={regErrors.email} />
                  <label className="flabel" htmlFor="reg-address">
                    Địa chỉ hiện tại{' '}
                    <span style={{ fontWeight: 500, color: 'var(--muted)' }}>
                      (không bắt buộc)
                    </span>
                  </label>
                  <input
                    id="reg-address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Ví dụ: Hương An, TP Huế"
                    autoComplete="street-address"
                  />
                  <label className="flabel" htmlFor="reg-dob">
                    Ngày sinh{' '}
                    <span style={{ fontWeight: 500, color: 'var(--muted)' }}>
                      (không bắt buộc)
                    </span>
                  </label>
                  <input
                    id="reg-dob"
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    autoComplete="bday"
                  />
                  <label className="flabel" htmlFor="reg-need">
                    Nhu cầu mua
                  </label>
                  <select
                    id="reg-need"
                    value={need}
                    onChange={(e) => setNeed(e.target.value)}
                  >
                    {NEED_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                  <label className="flabel" htmlFor="reg-lot">
                    Lô / căn quan tâm
                  </label>
                  <select id="reg-lot" value={lot} onChange={(e) => setLot(e.target.value)}>
                    {REGISTER_LOT_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                  <FieldError message={formError} />
                  <SubmitButton loading={false} className="w-full">
                    Tiếp tục →
                  </SubmitButton>
                </>
              ) : step === 2 ? (
                <>
                  <PasswordField
                    id="reg-password"
                    label="Mật khẩu *"
                    value={password}
                    onChange={setPassword}
                    placeholder="Ít nhất 6 ký tự"
                    error={regErrors.password}
                    autoComplete="new-password"
                  />
                  <DemoStrengthBar password={password} />
                  <PasswordField
                    id="reg-confirm"
                    label="Nhập lại mật khẩu *"
                    value={confirm}
                    onChange={setConfirm}
                    placeholder="Nhập lại mật khẩu"
                    error={regErrors.confirm}
                    autoComplete="new-password"
                  />
                  <label className="terms-row" htmlFor="reg-terms">
                    <input
                      id="reg-terms"
                      type="checkbox"
                      checked={agree}
                      onChange={(e) => setAgree(e.target.checked)}
                    />
                    <span>
                      Tôi đồng ý với điều khoản sử dụng và đồng ý để Emerald Bao Vinh liên
                      hệ tư vấn qua số điện thoại đã đăng ký.
                    </span>
                  </label>
                  <FieldError message={regErrors.agree} />
                  <FieldError message={formError} />
                  <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                    <button type="button" className="btn btn-outline" onClick={() => setStep(1)}>
                      ← Quay lại
                    </button>
                    <SubmitButton loading={false}>Kiểm tra lại thông tin →</SubmitButton>
                  </div>
                </>
              ) : (
                <>
                  <h4 style={{ fontSize: 18, margin: '0 0 6px', textAlign: 'center' }}>
                    Kiểm tra lại thông tin đăng ký
                  </h4>
                  <p className="card-line" style={{ textAlign: 'center', margin: '0 0 12px' }}>
                    Thông tin dưới đây sẽ được lưu vào tài khoản của bạn — kiểm tra kỹ trước
                    khi xác nhận.
                  </p>
                  <div className="rg-summary">
                    <div>
                      <span>Họ và tên</span>
                      <b>{name}</b>
                    </div>
                    <div>
                      <span>Số điện thoại (tên đăng nhập)</span>
                      <b>{phone}</b>
                    </div>
                    <div>
                      <span>Email</span>
                      <b>{email}</b>
                    </div>
                    <div>
                      <span>Địa chỉ hiện tại</span>
                      <b>{address || 'Chưa cung cấp'}</b>
                    </div>
                    <div>
                      <span>Ngày sinh</span>
                      <b>{dob ? formatDate(dob) : 'Chưa cung cấp'}</b>
                    </div>
                    <div>
                      <span>Nhu cầu mua</span>
                      <b>{need}</b>
                    </div>
                    <div>
                      <span>Lô / căn quan tâm</span>
                      <b>{lot}</b>
                    </div>
                    <div>
                      <span>Mật khẩu</span>
                      <b>•••••• (đã đặt, có thể hiện ở bước 2)</b>
                    </div>
                    <div>
                      <span>Đồng ý điều khoản</span>
                      <b>Đã đồng ý</b>
                    </div>
                  </div>
                  <FieldError message={formError} />
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button type="button" className="btn btn-outline" onClick={() => setStep(2)}>
                      ← Sửa lại
                    </button>
                    <SubmitButton loading={loading}>Xác nhận tạo tài khoản</SubmitButton>
                  </div>
                </>
              )}
              <p className="auth-note">
                Đã có tài khoản?{' '}
                <button type="button" className="linklike" onClick={() => setTab('login')}>
                  Đăng nhập
                </button>
              </p>
            </form>
          )}

          <p className="auth-note">
            Đăng nhập &amp; đặt lịch không gửi SMS, không dùng mã OTP.
          </p>
          <p className="auth-note">
            Liên hệ:{' '}
            <a href={SITE.hotlineTel} style={{ fontWeight: 800, color: 'var(--green-dark)' }}>
              {SITE.hotline}
            </a>{' '}
            ·{' '}
            <a
              href={SITE.facebook}
              target="_blank"
              rel="noreferrer"
              style={{ fontWeight: 800, color: 'var(--green-dark)' }}
            >
              Facebook
            </a>
          </p>
        </div>
      </div>
    </main>
  )
}
