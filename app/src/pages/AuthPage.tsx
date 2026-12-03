import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LOT_OPTIONS, NEED_OPTIONS, SITE } from '../data/content'
import { FieldError, PasswordField, PasswordStrengthBar, SubmitButton } from '../components/ui'

type Tab = 'login' | 'register'

/**
 * Đăng nhập / Đăng ký kiểu Lucian — landing page riêng căn giữa màn hình
 * (không modal): tab Đăng nhập / Đăng ký, lỗi hiện ngay dưới từng ô,
 * mật khẩu có nút hiện/ẩn + thanh độ mạnh, đăng ký 3 bước.
 * Ô đăng nhập chấp nhận cả email và SĐT/tên đăng nhập — chỉ kiểm tra
 * định dạng email khi chuỗi có '@' (Lucian 403).
 * Đăng nhập/đăng ký xong về homepage (cả user lẫn admin).
 */
export default function AuthPage() {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('login')
  const [loading, setLoading] = useState(false)
  const [formError, setFormError] = useState('')

  // --- Đăng nhập ---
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
      <div className="glass auth-card">
        <Link to="/" className="auth-back">
          ← Quay lại
        </Link>
        <h1>Chào mừng bạn 👋</h1>
        <p className="muted">
          Có tài khoản để đặt lịch xem đất — lịch được lưu vào tài khoản của bạn và gửi
          tới quản trị viên xác nhận, không qua SMS.
        </p>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            className={tab === 'login' ? 'on' : ''}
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
            className={tab === 'register' ? 'on' : ''}
            onClick={() => {
              setTab('register')
              setFormError('')
            }}
          >
            Đăng ký
          </button>
        </div>

        {tab === 'login' ? (
          <form onSubmit={handleLogin} noValidate>
            <h2>Đăng nhập bằng Email</h2>
            <div className="field">
              <label htmlFor="login-id">Số điện thoại hoặc tên đăng nhập</label>
              <input
                id="login-id"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Email hoặc tên đăng nhập"
                autoComplete="username"
                aria-invalid={Boolean(loginErrors.identifier)}
              />
              <small className="muted">Email hoặc tên đăng nhập</small>
              <FieldError message={loginErrors.identifier} />
            </div>
            <PasswordField
              id="login-password"
              label="Mật khẩu"
              value={loginPassword}
              onChange={setLoginPassword}
              error={loginErrors.password}
              autoComplete="current-password"
            />
            <FieldError message={formError} />
            <SubmitButton loading={loading}>Đăng nhập</SubmitButton>
            <p className="muted small">
              Chưa có tài khoản?{' '}
              <button
                type="button"
                className="link-btn"
                onClick={() => setTab('register')}
              >
                Đăng ký ngay
              </button>
            </p>
          </form>
        ) : regDone ? (
          <div className="reg-done">
            <p className="big-check">✓</p>
            <h2>Hoàn tất!</h2>
            <p>Tài khoản của bạn đã sẵn sàng để đặt lịch xem đất.</p>
            <p className="muted">Đang chuyển về trang chủ...</p>
          </div>
        ) : (
          <form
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
            <ol className="reg-steps" aria-label="Các bước đăng ký">
              <li className={step >= 1 ? 'on' : ''}>1 · Thông tin</li>
              <li className={step >= 2 ? 'on' : ''}>2 · Mật khẩu</li>
              <li className={step >= 3 ? 'on' : ''}>3 · Hoàn tất</li>
            </ol>

            {step === 1 ? (
              <>
                <div className="field">
                  <label htmlFor="reg-name">Họ và tên *</label>
                  <input
                    id="reg-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    aria-invalid={Boolean(regErrors.name)}
                  />
                  <FieldError message={regErrors.name} />
                </div>
                <div className="field">
                  <label htmlFor="reg-phone">Số điện thoại * (dùng làm tên đăng nhập)</label>
                  <input
                    id="reg-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    autoComplete="tel"
                    aria-invalid={Boolean(regErrors.phone)}
                  />
                  <FieldError message={regErrors.phone} />
                </div>
                <div className="field">
                  <label htmlFor="reg-email">Email *</label>
                  <input
                    id="reg-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    aria-invalid={Boolean(regErrors.email)}
                  />
                  <FieldError message={regErrors.email} />
                </div>
                <div className="field">
                  <label htmlFor="reg-address">Địa chỉ hiện tại</label>
                  <input
                    id="reg-address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    autoComplete="street-address"
                  />
                </div>
                <div className="field">
                  <label htmlFor="reg-dob">Ngày sinh</label>
                  <input
                    id="reg-dob"
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                  />
                </div>
                <div className="form-2col">
                  <label className="field">
                    <span>Nhu cầu mua</span>
                    <select value={need} onChange={(e) => setNeed(e.target.value)}>
                      {NEED_OPTIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Lô / căn quan tâm</span>
                    <select value={lot} onChange={(e) => setLot(e.target.value)}>
                      {['Chưa chọn', ...LOT_OPTIONS.slice(1)].map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <FieldError message={formError} />
                <SubmitButton loading={false}>Tiếp tục →</SubmitButton>
              </>
            ) : step === 2 ? (
              <>
                <PasswordField
                  id="reg-password"
                  label="Mật khẩu *"
                  value={password}
                  onChange={setPassword}
                  error={regErrors.password}
                  autoComplete="new-password"
                />
                <PasswordStrengthBar password={password} />
                <PasswordField
                  id="reg-confirm"
                  label="Nhập lại mật khẩu *"
                  value={confirm}
                  onChange={setConfirm}
                  error={regErrors.confirm}
                  autoComplete="new-password"
                />
                <label className="check-field">
                  <input
                    type="checkbox"
                    checked={agree}
                    onChange={(e) => setAgree(e.target.checked)}
                  />
                  <span>
                    Tôi đồng ý với điều khoản sử dụng và đồng ý để Emerald Bao Vinh liên hệ
                    tư vấn qua số điện thoại đã đăng ký.
                  </span>
                </label>
                <FieldError message={regErrors.agree} />
                <FieldError message={formError} />
                <div className="form-actions">
                  <button type="button" className="btn-ghost" onClick={() => setStep(1)}>
                    ← Quay lại
                  </button>
                  <SubmitButton loading={false}>Kiểm tra lại thông tin →</SubmitButton>
                </div>
              </>
            ) : (
              <>
                <h2>Kiểm tra lại thông tin đăng ký</h2>
                <p className="muted">
                  Thông tin dưới đây sẽ được lưu vào tài khoản của bạn — kiểm tra kỹ trước
                  khi xác nhận.
                </p>
                <dl className="summary">
                  <div>
                    <dt>Họ tên</dt>
                    <dd>{name}</dd>
                  </div>
                  <div>
                    <dt>Số điện thoại</dt>
                    <dd>{phone}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>{email}</dd>
                  </div>
                  {address ? (
                    <div>
                      <dt>Địa chỉ</dt>
                      <dd>{address}</dd>
                    </div>
                  ) : null}
                  {dob ? (
                    <div>
                      <dt>Ngày sinh</dt>
                      <dd>{dob}</dd>
                    </div>
                  ) : null}
                  <div>
                    <dt>Nhu cầu mua</dt>
                    <dd>{need}</dd>
                  </div>
                  <div>
                    <dt>Lô quan tâm</dt>
                    <dd>{lot}</dd>
                  </div>
                </dl>
                <FieldError message={formError} />
                <div className="form-actions">
                  <button type="button" className="btn-ghost" onClick={() => setStep(2)}>
                    ← Sửa lại
                  </button>
                  <SubmitButton loading={loading}>Xác nhận tạo tài khoản</SubmitButton>
                </div>
              </>
            )}
            <p className="muted small">
              Đã có tài khoản?{' '}
              <button type="button" className="link-btn" onClick={() => setTab('login')}>
                Đăng nhập
              </button>
            </p>
          </form>
        )}

        <p className="muted small auth-foot">
          Đăng nhập & đặt lịch không gửi SMS, không dùng mã OTP. Liên hệ:{' '}
          <a href={SITE.hotlineTel}>{SITE.hotline}</a> ·{' '}
          <a href={SITE.facebook} target="_blank" rel="noreferrer">
            Facebook
          </a>
        </p>
        <Link to="/" className="auth-back">
          ← Quay lại trang chủ
        </Link>
      </div>
    </main>
  )
}
