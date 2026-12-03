import { useState } from 'react'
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

/** Lỗi dưới ô nhập — class .ferr demo (kèm .show vì chỉ render khi có lỗi). */
export function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p className="ferr show" role="alert">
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
  const [show, setShow] = useState(false)
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="pw-wrap">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-err` : undefined}
        />
        <button
          type="button"
          className={`pw-toggle${show ? ' on' : ''}`}
          aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          onClick={() => setShow((s) => !s)}
        >
          <svg className="ic eye-on" aria-hidden="true" viewBox="0 0 24 24">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <svg className="ic eye-off" aria-hidden="true" viewBox="0 0 24 24">
            <path d="M3 3l18 18M10.6 5.1A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-2.9 3.6M6.6 6.9A16.9 16.9 0 0 0 2 12s3.5 7 10 7c1.5 0 2.9-.4 4.1-1M9.9 9.9a3 3 0 0 0 4.2 4.2" />
          </svg>
        </button>
      </div>
      {error ? (
        <p className="ferr show" id={`${id}-err`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/**
 * Độ mạnh mật khẩu theo đúng demo v22 (Lucian 404): thang 0–4, KHÔNG tính
 * chữ thường vào điểm; điểm = (≥6 ký tự) + (≥10 ký tự) + (chữ hoa, kể cả
 * tiếng Việt À–Ỹ) + (chữ số) + (ký tự đặc biệt), chặn tối đa 4.
 * Thanh rộng điểm × 25%; nhãn không hậu tố "(n/5)".
 * (AuthPage tự viết DemoStrengthBar với scorer riêng theo cùng quy tắc demo;
 * hàm này giữ đồng bộ để dùng chung khi cần. Component
 * PasswordStrengthBar cũ thang 0–5 đã bỏ vì không còn chỗ nào dùng.)
 */
export function passwordStrength(pw: string): { score: number; label: string } {
  let score = 0
  if (pw.length >= 6) score += 1
  if (pw.length >= 10) score += 1
  if (/[A-ZÀ-Ỹ]/.test(pw)) score += 1
  if (/\d/.test(pw)) score += 1
  if (/[^A-Za-zÀ-ỹ0-9]/.test(pw)) score += 1
  score = Math.min(4, score)
  const labels = ['—', 'Yếu', 'Trung bình', 'Mạnh', 'Rất mạnh']
  return { score, label: labels[score] ?? '—' }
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
