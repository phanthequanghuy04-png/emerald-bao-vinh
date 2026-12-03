import { useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { BOOKING_STATUS_LABEL, VISIT_STATUS_LABEL } from '../data/content'
import { formatDate, formatVnd } from '../lib/format'
import { FieldError, PasswordField, SubmitButton } from '../components/ui'
import { showToast } from '../lib/toast'

/** Khung chung cho các trang Profile: nav riêng + nút quay lại trang chủ. */
export function ProfileLayout() {
  const { user, loading } = useAuth()
  if (loading) return <main className="page"><p>Đang tải...</p></main>
  if (!user) return <Navigate to="/dang-nhap" replace />
  return (
    <main id="main" className="page profile-page">
      <div className="profile-head">
        <Link to="/" className="btn-ghost">
          ← Quay lại trang chủ
        </Link>
        <h1>Profile cá nhân</h1>
        <p className="muted">Xin chào, {user.name}</p>
      </div>
      <nav className="profile-nav" aria-label="Menu tài khoản">
        <NavLink to="/profile/thong-tin" className={({ isActive }) => (isActive ? 'on' : '')}>
          Thông tin cá nhân
        </NavLink>
        <NavLink to="/profile/lich-xem-dat" className={({ isActive }) => (isActive ? 'on' : '')}>
          Lịch xem đất của tôi
        </NavLink>
        <NavLink to="/profile/doi-mat-khau" className={({ isActive }) => (isActive ? 'on' : '')}>
          Đổi mật khẩu
        </NavLink>
        {user.role === 'admin' ? (
          <NavLink to="/profile/admin" className={({ isActive }) => (isActive ? 'on' : '')}>
            Khu vực Admin
          </NavLink>
        ) : null}
      </nav>
      <Outlet />
    </main>
  )
}

export function ProfileInfoPage() {
  const { user, logout } = useAuth()
  if (!user) return null
  return (
    <section className="glass">
      <h2>Thông tin cá nhân</h2>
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
          <dt>Email</dt>
          <dd>{user.email ?? '—'}</dd>
        </div>
        <div>
          <dt>Địa chỉ</dt>
          <dd>{user.address ?? '—'}</dd>
        </div>
        <div>
          <dt>Ngày sinh</dt>
          <dd>{user.dob ? formatDate(user.dob) : '—'}</dd>
        </div>
        <div>
          <dt>Nhu cầu mua</dt>
          <dd>{user.need ?? '—'}</dd>
        </div>
        <div>
          <dt>Lô quan tâm</dt>
          <dd>{user.lot ?? '—'}</dd>
        </div>
        <div>
          <dt>Vai trò</dt>
          <dd>{user.role === 'admin' ? 'Quản trị viên' : 'Khách hàng'}</dd>
        </div>
      </dl>
      <div className="form-actions">
        <Link to="/kien-thuc-lien-he" className="btn-primary">
          Đặt lịch xem đất
        </Link>
        <button type="button" className="btn-ghost" onClick={logout}>
          Đăng xuất
        </button>
      </div>
    </section>
  )
}

export function MyVisitsPage() {
  const { user, getMyVisits, getMyBookings, updateVisit } = useAuth()
  const [visits, setVisits] = useState<Awaited<ReturnType<typeof getMyVisits>>>([])
  const [bookings, setBookings] = useState<Awaited<ReturnType<typeof getMyBookings>>>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<number | null>(null)
  const [editDate, setEditDate] = useState('')
  const [editTime, setEditTime] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const reload = async () => {
    const [v, b] = await Promise.all([getMyVisits(), getMyBookings()])
    setVisits(v)
    setBookings(b)
    setLoading(false)
  }

  useEffect(() => {
    void reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!user) return null
  if (loading) return <p>Đang tải lịch của bạn...</p>

  const handleSaveEdit = async (id: number) => {
    setSaving(true)
    setError('')
    try {
      await updateVisit(id, { date: editDate || null, time: editTime || null })
      setEditing(null)
      showToast('Đã cập nhật lịch xem đất.')
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không lưu được, vui lòng thử lại.')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = async (id: number) => {
    if (!window.confirm('Hủy lịch xem đất này?')) return
    setSaving(true)
    try {
      await updateVisit(id, { status: 'cancelled' })
      showToast('Đã hủy lịch xem đất.')
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không hủy được, vui lòng thử lại.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section>
      <div className="glass">
        <h2>Lịch xem đất của tôi</h2>
        {visits.length === 0 ? (
          <p className="muted">Bạn chưa có lịch xem đất nào.</p>
        ) : (
          <ul className="visit-list">
            {visits.map((v) => (
              <li key={v.id} className="visit-item">
                <div>
                  <strong>
                    {formatDate(v.visit_date)}
                    {v.visit_time ? ` · ${v.visit_time}` : ''}
                  </strong>
                  <span className={`status-pill st-${v.status}`}>
                    {VISIT_STATUS_LABEL[v.status] ?? v.status}
                  </span>
                  <p className="muted">
                    {v.need} · Lô: {v.lot}
                    {v.message ? ` · ${v.message}` : ''}
                    {v.admin_note ? ` · Ghi chú admin: ${v.admin_note}` : ''}
                  </p>
                  {editing === v.id ? (
                    <div className="form-2col">
                      <label className="field">
                        <span>Ngày mới</span>
                        <input
                          type="date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                        />
                      </label>
                      <label className="field">
                        <span>Giờ mới</span>
                        <input
                          type="time"
                          value={editTime}
                          onChange={(e) => setEditTime(e.target.value)}
                        />
                      </label>
                      <div className="form-actions">
                        <button
                          type="button"
                          className="btn-primary"
                          disabled={saving}
                          onClick={() => void handleSaveEdit(v.id)}
                        >
                          {saving ? 'Đang xử lý...' : 'Lưu ngày giờ mới'}
                        </button>
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => setEditing(null)}
                        >
                          Hủy sửa
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
                {v.status !== 'cancelled' ? (
                  <div className="visit-actions">
                    <button
                      type="button"
                      className="btn-ghost small"
                      onClick={() => {
                        setEditing(v.id)
                        setEditDate(v.visit_date ?? '')
                        setEditTime(v.visit_time ?? '')
                      }}
                    >
                      Đổi ngày giờ
                    </button>
                    <button
                      type="button"
                      className="btn-ghost small danger"
                      disabled={saving}
                      onClick={() => void handleCancel(v.id)}
                    >
                      Hủy lịch
                    </button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <FieldError message={error} />
        <Link to="/kien-thuc-lien-he" className="btn-primary">
          Đặt lịch xem đất mới
        </Link>
      </div>

      <div className="glass">
        <h2>Booking giữ chỗ của tôi</h2>
        {bookings.length === 0 ? (
          <p className="muted">Bạn chưa có booking giữ chỗ nào.</p>
        ) : (
          <ul className="visit-list">
            {bookings.map((b) => (
              <li key={b.id} className="visit-item">
                <div>
                  <strong>{b.code}</strong>
                  <span className={`status-pill st-${b.status}`}>
                    {BOOKING_STATUS_LABEL[b.status] ?? b.status}
                  </span>
                  <p className="muted">
                    Cọc giữ chỗ {formatVnd(b.amount)} · Chiết khấu {b.discount_percent}%
                    {b.note ? ` · ${b.note}` : ''}
                    {b.admin_note ? ` · Ghi chú admin: ${b.admin_note}` : ''}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

export function ChangePasswordPage() {
  const { changePassword } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setDone(false)
    if (next.length < 6) {
      setError('Mật khẩu mới cần ít nhất 6 ký tự.')
      return
    }
    if (next !== confirm) {
      setError('Mật khẩu mới nhập lại chưa khớp.')
      return
    }
    setLoading(true)
    try {
      await changePassword(current, next)
      setDone(true)
      setCurrent('')
      setNext('')
      setConfirm('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đổi mật khẩu thất bại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="glass">
      <h2>Đổi mật khẩu</h2>
      <form onSubmit={handleSubmit}>
        <PasswordField
          id="cp-current"
          label="Mật khẩu hiện tại"
          value={current}
          onChange={setCurrent}
          autoComplete="current-password"
        />
        <PasswordField
          id="cp-new"
          label="Mật khẩu mới (ít nhất 6 ký tự)"
          value={next}
          onChange={setNext}
          autoComplete="new-password"
        />
        <PasswordField
          id="cp-confirm"
          label="Nhập lại mật khẩu mới"
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
        />
        <FieldError message={error} />
        {done ? <p className="success-msg">Đã đổi mật khẩu thành công.</p> : null}
        <SubmitButton loading={loading}>Đổi mật khẩu</SubmitButton>
      </form>
    </section>
  )
}
