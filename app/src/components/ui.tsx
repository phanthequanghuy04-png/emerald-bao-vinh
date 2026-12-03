import type { ReactNode } from 'react'

/** Nút submit có trạng thái loading: spinner + "Đang xử lý..." (yêu cầu kỹ thuật 2026-12-03). */
export function SubmitButton({
  loading,
  children,
  className = '',
  disabled,
}: {
  loading: boolean
  children: ReactNode
  className?: string
  disabled?: boolean
}) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className={`btn-primary ${className}`}
      aria-busy={loading}
    >
      {loading ? (
        <>
          <span className="spinner" aria-hidden="true" />
          Đang xử lý...
        </>
      ) : (
        children
      )}
    </button>
  )
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p className="field-error" role="alert">
      {message}
    </p>
  )
}

export function PasswordField({
  id,
  label,
  value,
  onChange,
  error,
  placeholder,
  autoComplete,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  error?: string
  placeholder?: string
  autoComplete?: string
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-with-btn">
        <input
          id={id}
          type="password"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-err` : undefined}
        />
        <button
          type="button"
          className="show-pass"
          aria-label="Hiện / ẩn mật khẩu"
          onClick={(e) => {
            const input = (e.currentTarget.parentElement?.querySelector('input') ??
              null) as HTMLInputElement | null
            if (input) input.type = input.type === 'password' ? 'text' : 'password'
          }}
        >
          👁
        </button>
      </div>
      {error ? (
        <p className="field-error" id={`${id}-err`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/** Thanh độ mạnh mật khẩu (Lucian 404): 5 yêu cầu như web cũ. */
export function passwordStrength(pw: string): { score: number; label: string } {
  let score = 0
  if (pw.length >= 6) score += 1
  if (/[A-Z]/.test(pw)) score += 1
  if (/[a-z]/.test(pw)) score += 1
  if (/[0-9]/.test(pw)) score += 1
  if (/[^A-Za-z0-9]/.test(pw)) score += 1
  const label =
    score <= 1 ? 'Yếu' : score <= 3 ? 'Trung bình' : score === 4 ? 'Mạnh' : 'Rất mạnh'
  return { score, label }
}

export function PasswordStrengthBar({ password }: { password: string }) {
  const { score, label } = passwordStrength(password)
  if (!password) return null
  return (
    <div className="pw-strength" aria-live="polite">
      <div className="pw-bar">
        <span style={{ width: `${(score / 5) * 100}%` }} data-score={score} />
      </div>
      <span className="pw-label">
        Độ mạnh mật khẩu: {label} ({score}/5)
      </span>
      <ul className="pw-reqs">
        <li className={password.length >= 6 ? 'ok' : ''}>Ít nhất 6 ký tự</li>
        <li className={/[A-Z]/.test(password) ? 'ok' : ''}>Có chữ hoa (A–Z)</li>
        <li className={/[a-z]/.test(password) ? 'ok' : ''}>Có chữ thường (a–z)</li>
        <li className={/[0-9]/.test(password) ? 'ok' : ''}>Có chữ số (0–9)</li>
        <li className={/[^A-Za-z0-9]/.test(password) ? 'ok' : ''}>
          Có ký tự đặc biệt (!@#$…)
        </li>
      </ul>
    </div>
  )
}

/** Thẻ thủy tinh dùng chung. */
export function GlassCard({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={`glass ${className}`}>{children}</div>
}
