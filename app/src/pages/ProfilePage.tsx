import { useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { BOOKING_STATUS_LABEL, VISIT_STATUS_LABEL } from '../data/content'
import { formatDate, formatVnd } from '../lib/format'
import { FieldError, SubmitButton } from '../components/ui'
import { showToast } from '../lib/toast'

/** Chip trạng thái theo demo: st-chip + st-ok / st-cancel / st-wait. */
function statusChipClass(status: string): string {
  if (status === 'confirmed' || status === 'completed') return 'st-chip st-ok'
  if (status === 'cancelled') return 'st-chip st-cancel'
  return 'st-chip st-wait'
}

/** Khung chung cho các trang Profile: nav riêng + nút quay lại trang chủ. */
export function ProfileLayout() {
  const { user, loading } = useAuth()
  if (loading)
    return (
      <main className="page">
        <div className="form-card glass" role="status" aria-live="polite">
          <p className="card-line" style={{ margin: 0 }}>
            Đang tải dữ liệu tài khoản…
          </p>
        </div>
      </main>
    )
  if (!user) return <Navigate to="/dang-nhap" replace />
  return (
    <main id="main" className="page profile-page">
      <div className="pf-topbar">
        <Link to="/" className="btn btn-outline pf-back">
          ← Quay lại trang chủ
        </Link>
        <div className="sec-head" style={{ margin: 0 }}>
          <div className="kicker">Profile cá nhân</div>
          <h2>Xin chào, {user.name}</h2>
        </div>
      </div>
      <nav className="profile-nav" aria-label="Menu tài khoản">
        <NavLink
          to="/profile/thong-tin"
          className={({ isActive }) => `pf-nav-item${isActive ? ' active' : ''}`}
        >
          <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
          </svg>
          Thông tin cá nhân
        </NavLink>
        <NavLink
          to="/profile/lich-xem-dat"
          className={({ isActive }) => `pf-nav-item${isActive ? ' active' : ''}`}
        >
          <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M3 10h18M8 3v4M16 3v4" />
          </svg>
          Lịch xem đất của tôi
        </NavLink>
        <NavLink
          to="/profile/doi-mat-khau"
          className={({ isActive }) => `pf-nav-item${isActive ? ' active' : ''}`}
        >
          <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
            <circle cx="8" cy="16" r="4" />
            <path d="m11 13 9-9M17 4l3 3M14 7l3 3" />
          </svg>
          Đổi mật khẩu
        </NavLink>
        {user.role === 'admin' ? (
          <NavLink
            to="/profile/admin"
            className={({ isActive }) => `pf-nav-item${isActive ? ' active' : ''}`}
          >
            <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
              <path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10Z" />
              <path d="m9 11.5 2 2 4-4.5" />
            </svg>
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
    <section className="form-card">
      <h3 style={{ fontSize: 19, marginBottom: 10 }}>Thông tin cá nhân</h3>
      <p style={{ margin: '0 0 16px', fontSize: 15 }}>
        <b>Họ tên:</b> {user.name}
        <br />
        <b>Số điện thoại:</b> {user.phone}
        {user.email ? (
          <>
            <br />
            <b>Email:</b> {user.email}
          </>
        ) : null}
        {user.address ? (
          <>
            <br />
            <b>Địa chỉ:</b> {user.address}
          </>
        ) : null}
        {user.dob ? (
          <>
            <br />
            <b>Ngày sinh:</b> {formatDate(user.dob)}
          </>
        ) : null}
        {user.need || user.lot ? (
          <>
            <br />
            <b>Nhu cầu mua:</b> {user.need ?? '—'} · <b>Lô/căn quan tâm:</b>{' '}
            {user.lot ?? 'Chưa chọn'}
          </>
        ) : null}
        <br />
        <b>Loại tài khoản:</b> {user.role === 'admin' ? 'Admin' : 'Khách hàng'}
      </p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <Link to="/kien-thuc-lien-he" className="btn">
          Đặt lịch xem đất
        </Link>
        <button type="button" className="btn btn-outline" onClick={logout}>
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
  // Ngày hôm nay theo giờ Việt Nam (YYYY-MM-DD) — ô đổi ngày xem đất
  // không cho chọn ngày quá khứ (backend vốn đã chặn).
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
  const [editTime, setEditTime] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [armCancel, setArmCancel] = useState<number | null>(null)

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
    if (armCancel !== id) {
      setArmCancel(id)
      return
    }
    setArmCancel(null)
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
      <div className="form-card">
        <h3 style={{ fontSize: 19, marginBottom: 6 }}>Lịch xem đất của tôi</h3>
        {visits.length === 0 ? (
          <p className="empty-note">
            Bạn chưa đặt lịch nào.{' '}
            <Link to="/kien-thuc-lien-he" style={{ fontWeight: 800, color: 'var(--blue)' }}>
              Đặt lịch xem đất →
            </Link>
          </p>
        ) : (
          <div>
            {visits.map((v) => (
              <div key={v.id} className="bk-row">
                <div className="bk-main">
                  <b>{v.customer_name}</b> — {v.phone}
                  <span>
                    {v.need === 'Khác' && v.need_other ? `Khác: ${v.need_other}` : v.need} · Lô/căn: {v.lot || 'Chưa chọn'}
                  </span>
                  <span>
                    Ngày hẹn xem đất:{' '}
                    {v.visit_date ? formatDate(v.visit_date) : 'Chưa chọn ngày'}
                    {v.visit_time ? ` · ${v.visit_time}` : ''}
                  </span>
                  {v.message ? <span>Ghi chú: {v.message}</span> : null}
                  {v.admin_note ? (
                    <span className="adm-note">Ghi chú từ Em Hà: {v.admin_note}</span>
                  ) : null}
                </div>
                <span className={statusChipClass(v.status)}>
                  {VISIT_STATUS_LABEL[v.status] ?? v.status}
                </span>
                {v.status !== 'cancelled' ? (
                  <div className="bk-actions">
                    <button
                      type="button"
                      onClick={() => {
                        if (editing === v.id) {
                          setEditing(null)
                        } else {
                          setEditing(v.id)
                          setEditDate(v.visit_date ?? '')
                          setEditTime(v.visit_time ?? '')
                        }
                      }}
                    >
                      {editing === v.id ? 'Đóng sửa' : 'Sửa ngày hẹn'}
                    </button>
                    <button
                      type="button"
                      className="bk-cancel"
                      disabled={saving}
                      onClick={() => void handleCancel(v.id)}
                    >
                      {armCancel === v.id ? 'Bấm nữa để hủy thật' : 'Hủy lịch'}
                    </button>
                  </div>
                ) : null}
                {editing === v.id ? (
                  <div className="bk-edit">
                    <div className="row2">
                      <label>
                        Ngày xem đất
                        <input
                          type="date"
                          value={editDate}
                          min={today}
                          onChange={(e) => setEditDate(e.target.value)}
                        />
                      </label>
                      <label>
                        Giờ hẹn
                        <input
                          type="time"
                          value={editTime}
                          onChange={(e) => setEditTime(e.target.value)}
                        />
                      </label>
                    </div>
                    <div className="bk-actions">
                      <button
                        type="button"
                        className="bk-confirm"
                        disabled={saving}
                        onClick={() => void handleSaveEdit(v.id)}
                      >
                        {saving ? 'Đang xử lý...' : 'Lưu thay đổi'}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
        <FieldError message={error} />
        <Link to="/kien-thuc-lien-he" className="btn">
          Đặt lịch xem đất mới
        </Link>
      </div>

      <div className="form-card">
        <h3 style={{ fontSize: 19, marginBottom: 6 }}>Booking giữ chỗ của tôi</h3>
        {bookings.length === 0 ? (
          <p className="card-line">Bạn chưa có booking giữ chỗ nào.</p>
        ) : (
          <div>
            {bookings.map((b) => (
              <div key={b.id} className="bk-row">
                <div className="bk-main">
                  <b>{b.code}</b> — {b.customer_name} · {b.phone}
                  <span>
                    Cọc giữ chỗ {formatVnd(b.amount)} · Chiết khấu {b.discount_percent}%
                  </span>
                  {b.note ? <span>Ghi chú: {b.note}</span> : null}
                  {b.admin_note ? (
                    <span className="adm-note">Ghi chú từ Em Hà: {b.admin_note}</span>
                  ) : null}
                </div>
                <span className={statusChipClass(b.status)}>
                  {BOOKING_STATUS_LABEL[b.status] ?? b.status}
                </span>
              </div>
            ))}
          </div>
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
    <section className="form-card">
      <h3 style={{ fontSize: 19, marginBottom: 10 }}>Đổi mật khẩu</h3>
      <form className="reg" onSubmit={handleSubmit}>
        <label className="flabel" htmlFor="cp-current">
          Mật khẩu hiện tại
        </label>
        <input
          id="cp-current"
          type="password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          autoComplete="current-password"
        />
        <label className="flabel" htmlFor="cp-new">
          Mật khẩu mới{' '}
          <span style={{ fontWeight: 500, color: 'var(--muted)' }}>
            (ít nhất 6 ký tự)
          </span>
        </label>
        <input
          id="cp-new"
          type="password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          autoComplete="new-password"
        />
        <label className="flabel" htmlFor="cp-confirm">
          Nhập lại mật khẩu mới
        </label>
        <input
          id="cp-confirm"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
        />
        <FieldError message={error} />
        {done ? (
          <p className="auth-ok" style={{ display: 'block' }}>
            Đã đổi mật khẩu thành công.
          </p>
        ) : null}
        <SubmitButton loading={loading}>Đổi mật khẩu</SubmitButton>
      </form>
    </section>
  )
}

/**
 * Thẻ giới thiệu khu vực Admin trong Profile (chỉ tài khoản admin mới thấy).
 * Hợp đồng với Agent A (route /profile/admin trong App.tsx): A render
 * component này trong layout Profile thay vì render thẳng AdminPage.
 * Props chấp nhận số lượng hoặc danh sách (đếm theo .length) để bên gọi
 * truyền theo dữ liệu admin sẵn có.
 */
export function AdminIntroCard({
  accounts,
  visits,
}: {
  accounts: number | readonly unknown[]
  visits: number | readonly unknown[]
}) {
  const nAccounts = typeof accounts === 'number' ? accounts : accounts.length
  const nVisits = typeof visits === 'number' ? visits : visits.length
  return (
    <section className="form-card">
      <h3 style={{ fontSize: 19, marginBottom: 8 }}>🛡️ Khu vực Admin</h3>
      <p className="card-line">
        Bạn đang đăng nhập bằng tài khoản quản trị. Chỉ tài khoản admin mới thấy mục này
        trong Profile và mới mở được trang Admin.
      </p>
      <p style={{ fontSize: 14.5, fontWeight: 700, margin: '10px 0 0' }}>
        Hiện có {nAccounts} tài khoản · {nVisits} lịch đặt xem đất.
      </p>
      <Link to="/admin" className="btn btn-gold" style={{ marginTop: 12 }}>
        Vào trang Admin →
      </Link>
    </section>
  )
}
