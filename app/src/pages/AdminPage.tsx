import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  deleteAdminLotApi,
  deleteAdminUserApi,
  getAdminBookingsApi,
  getAdminLotsApi,
  getAdminSiteVisitsApi,
  getAdminStatsApi,
  getAdminUsersApi,
  updateAdminBookingApi,
  updateAdminLotApi,
  updateAdminSiteVisitApi,
  updateAdminUserApi,
} from '../lib/api'
import type { AdminStats, Booking, Lot, SiteVisit, User, VisitStatus } from '../lib/api'
import {
  LS_ACCOUNTS,
  getLocalAccounts,
  getLocalBookings,
  getLocalLots,
  getLocalVisits,
  updateLocalBooking,
  updateLocalVisit,
} from '../lib/localStore'
import type { LocalAccount } from '../lib/localStore'
import {
  BOOKING_STATUS_LABEL,
  LOT_STATUS_LABEL,
  SITE,
  VISIT_STATUS_LABEL,
} from '../data/content'
import { downloadCsv, formatDate, formatVnd, toCsv } from '../lib/format'
import { showToast } from '../lib/toast'

/** Chip trạng thái theo demo: st-chip + st-ok / st-cancel / st-wait. */
function statusChipClass(status: string): string {
  if (status === 'confirmed' || status === 'completed') return 'st-chip st-ok'
  if (status === 'cancelled') return 'st-chip st-cancel'
  return 'st-chip st-wait'
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key)
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}

function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Bỏ qua.
  }
}

/**
 * Trang Admin — chỉ tài khoản admin mới thấy trong Profile và mới mở được.
 * Tổng quan số liệu, danh sách tài khoản (tìm kiếm/lọc, xem chi tiết, đổi
 * vai trò, khóa, xóa), danh sách lịch đặt (tìm kiếm/lọc theo trạng thái và
 * ngày, xác nhận/hủy/đổi ngày giờ/ghi chú), danh sách booking giữ chỗ,
 * quản lý lô, xuất CSV. API trước, local sau (khi backend chưa chạy).
 */
export default function AdminPage() {
  const { user, mode } = useAuth()
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [visits, setVisits] = useState<SiteVisit[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [lots, setLots] = useState<Lot[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const [userQ, setUserQ] = useState('')
  const [userRole, setUserRole] = useState<'all' | 'admin' | 'user' | 'locked' | 'active'>('all')
  const [visitQ, setVisitQ] = useState('')
  const [visitStatus, setVisitStatus] = useState<'all' | 'pending' | 'confirmed' | 'cancelled'>('all')
  const [visitDate, setVisitDate] = useState('')
  const [bookingQ, setBookingQ] = useState('')
  const [bookingStatus, setBookingStatus] = useState<'all' | 'pending' | 'confirmed' | 'cancelled' | 'completed'>('all')
  const [detailUser, setDetailUser] = useState<User | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)
  const [editVisit, setEditVisit] = useState<SiteVisit | null>(null)
  const [editDate, setEditDate] = useState('')
  // Ngày hôm nay theo giờ Việt Nam (YYYY-MM-DD) — ô đổi ngày hẹn gặp
  // không cho chọn ngày quá khứ (backend vốn đã chặn).
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
  const [editTime, setEditTime] = useState('')
  const [editStatus, setEditStatus] = useState<VisitStatus>('pending')
  const [editNote, setEditNote] = useState('')

  const isApi = mode === 'api'

  const loadAll = async () => {
    setLoading(true)
    setError('')
    try {
      if (isApi) {
        const [s, u, v, b, l] = await Promise.all([
          getAdminStatsApi(),
          getAdminUsersApi(),
          getAdminSiteVisitsApi(),
          getAdminBookingsApi(),
          getAdminLotsApi(),
        ])
        setStats(s)
        setUsers(u)
        setVisits(v)
        setBookings(b)
        setLots(l)
      } else {
        const localUsers = getLocalAccounts().map((a, i) => ({
          id: i + 1,
          name: a.name,
          email: a.email ?? null,
          phone: a.phone,
          role: a.role,
          address: a.address ?? null,
          dob: a.dob ?? null,
          need: a.need ?? null,
          lot: a.lot ?? null,
          locked: a.locked ? 1 : 0,
          created_at: a.createdAt,
        }))
        const localVisits = getLocalVisits()
        const localBookings = getLocalBookings()
        const localLots = getLocalLots()
        const countBy = (list: { status: string }[]) => {
          const out: Record<string, number> = { pending: 0, confirmed: 0, cancelled: 0, completed: 0 }
          list.forEach((x) => {
            if (out[x.status] !== undefined) out[x.status] += 1
          })
          return out
        }
        const lotsByStatus: Record<string, number> = {}
        localLots.forEach((x) => {
          lotsByStatus[x.status] = (lotsByStatus[x.status] || 0) + 1
        })
        setStats({
          users: localUsers.length,
          site_visits: countBy(localVisits),
          bookings: countBy(localBookings),
          lots: lotsByStatus,
        })
        setUsers(localUsers)
        setVisits(localVisits)
        setBookings(localBookings)
        setLots(localLots)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được dữ liệu quản trị.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isApi])

  const filteredUsers = useMemo(() => {
    const q = userQ.trim().toLowerCase()
    return users.filter((u) => {
      if (userRole === 'admin' && u.role !== 'admin') return false
      if (userRole === 'user' && u.role !== 'user') return false
      if (userRole === 'locked' && !u.locked) return false
      if (userRole === 'active' && u.locked) return false
      if (!q) return true
      return `${u.name} ${u.phone} ${u.email ?? ''} ${u.address ?? ''} ${u.need ?? ''} ${u.lot ?? ''}`
        .toLowerCase()
        .includes(q)
    })
  }, [users, userQ, userRole])

  const filteredVisits = useMemo(() => {
    const q = visitQ.trim().toLowerCase()
    return visits.filter((v) => {
      if (visitStatus !== 'all' && v.status !== visitStatus) return false
      if (visitDate && v.visit_date !== visitDate) return false
      if (!q) return true
      return `${v.customer_name} ${v.phone} ${v.email ?? ''} ${v.lot} ${v.need} ${v.need_other ?? ''}`
        .toLowerCase()
        .includes(q)
    })
  }, [visits, visitQ, visitStatus, visitDate])

  const filteredBookings = useMemo(() => {
    const q = bookingQ.trim().toLowerCase()
    return bookings.filter((b) => {
      if (bookingStatus !== 'all' && b.status !== bookingStatus) return false
      if (!q) return true
      return `${b.code} ${b.customer_name} ${b.phone} ${b.email ?? ''}`
        .toLowerCase()
        .includes(q)
    })
  }, [bookings, bookingQ, bookingStatus])

  /** Số lịch xem đất của một tài khoản (khớp theo user_id, dự phòng theo SĐT). */
  const visitCountOf = (u: User) =>
    visits.filter((v) => v.user_id === u.id || v.phone === u.phone).length

  if (!user || user.role !== 'admin') {
    return (
      <main id="main" className="page">
        <div className="form-card">
          <h3 style={{ fontSize: 19, marginBottom: 8 }}>Trang này chỉ dành cho admin</h3>
          <p className="card-line">Vui lòng đăng nhập bằng tài khoản admin để xem.</p>
          <Link to="/dang-nhap" className="btn" style={{ marginTop: 12 }}>
            Tới trang đăng nhập
          </Link>
        </div>
      </main>
    )
  }

  const runAdmin = async (fn: () => Promise<void>, okMsg: string) => {
    setBusy(true)
    setError('')
    try {
      await fn()
      showToast(okMsg)
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Thao tác thất bại.')
    } finally {
      setBusy(false)
    }
  }

  const handleUserPatch = (id: number, patch: { role?: 'user' | 'admin'; locked?: boolean }) =>
    runAdmin(async () => {
      if (isApi) {
        await updateAdminUserApi(id, patch)
      } else {
        const accounts = loadJson<LocalAccount[]>(LS_ACCOUNTS, [])
        const idx = accounts.findIndex((_, i) => i + 1 === id)
        if (idx < 0) throw new Error('Không tìm thấy tài khoản.')
        if (accounts[idx].phone === 'admin' && (patch.role !== undefined || patch.locked !== undefined)) {
          throw new Error('Tài khoản admin gốc không thể đổi vai trò hay khóa.')
        }
        accounts[idx] = { ...accounts[idx], ...patch }
        saveJson(LS_ACCOUNTS, accounts)
      }
    }, 'Đã cập nhật tài khoản.')

  const handleUserDelete = (u: User) => {
    if (u.phone === 'admin') {
      setError('Tài khoản admin gốc không thể xóa.')
      return
    }
    if (confirmDelete !== u.id) {
      setConfirmDelete(u.id)
      return
    }
    setConfirmDelete(null)
    void runAdmin(async () => {
      if (isApi) {
        await deleteAdminUserApi(u.id)
      } else {
        const accounts = loadJson<LocalAccount[]>(LS_ACCOUNTS, [])
        saveJson(
          LS_ACCOUNTS,
          accounts.filter((_, i) => i + 1 !== u.id),
        )
      }
    }, 'Đã xóa tài khoản.')
  }

  const handleVisitStatus = (v: SiteVisit, status: 'confirmed' | 'cancelled') =>
    runAdmin(async () => {
      if (isApi) {
        await updateAdminSiteVisitApi(v.id, { status })
      } else {
        updateLocalVisit(v.id, { status })
      }
    }, `Đã ${status === 'confirmed' ? 'xác nhận' : 'hủy'} lịch.`)

  const handleVisitSave = () =>
    runAdmin(async () => {
      if (!editVisit) return
      const patch = {
        date: editDate || null,
        time: editTime || null,
        status: editStatus,
        admin_note: editNote || null,
      }
      if (isApi) {
        await updateAdminSiteVisitApi(editVisit.id, patch)
      } else {
        updateLocalVisit(editVisit.id, {
          visit_date: patch.date,
          visit_time: patch.time,
          status: patch.status,
          admin_note: patch.admin_note,
        })
      }
      setEditVisit(null)
    }, 'Đã cập nhật lịch xem đất.')

  const handleBookingStatus = (b: Booking, status: 'confirmed' | 'cancelled' | 'completed') =>
    runAdmin(async () => {
      if (isApi) {
        await updateAdminBookingApi(b.id, { status })
      } else {
        updateLocalBooking(b.id, { status })
      }
    }, 'Đã cập nhật booking.')

  const handleLotStatus = (lot: Lot, status: Lot['status']) => {
    // Local: không có DB nên chỉ đổi trong bộ nhớ phiên xem (loadAll sẽ
    // nạp lại từ seed nếu gọi lại) — báo rõ cho admin, không gọi runAdmin.
    if (!isApi) {
      setLots((prev) => prev.map((x) => (x.id === lot.id ? { ...x, status } : x)))
      showToast('Đã đổi trạng thái lô (chỉ trong phiên xem local — backend chưa chạy).')
      return
    }
    void runAdmin(async () => {
      await updateAdminLotApi(lot.id, { status })
    }, 'Đã cập nhật trạng thái lô.')
  }

  const handleLotDelete = (lot: Lot) => {
    if (!window.confirm(`Xóa lô ${lot.code}?`)) return
    if (!isApi) {
      setLots((prev) => prev.filter((x) => x.id !== lot.id))
      showToast('Đã xóa lô (chỉ trong phiên xem local — backend chưa chạy).')
      return
    }
    void runAdmin(async () => {
      await deleteAdminLotApi(lot.id)
    }, 'Đã xóa lô.')
  }

  const exportUsers = () => {
    const rows = filteredUsers.map((u) => ({
      'Họ tên': u.name,
      'SĐT': u.phone,
      Email: u.email ?? '',
      'Vai trò': u.role,
      'Địa chỉ': u.address ?? '',
      'Ngày sinh': u.dob ?? '',
      'Nhu cầu': u.need ?? '',
      'Lô quan tâm': u.lot ?? '',
      'Bị khóa': u.locked ? 'Có' : 'Không',
    }))
    downloadCsv('ebv-tai-khoan.csv', toCsv(rows, Object.keys(rows[0] ?? { 'Họ tên': '' })))
  }

  const exportVisits = () => {
    const rows = filteredVisits.map((v) => ({
      'Khách': v.customer_name,
      'SĐT': v.phone,
      Email: v.email ?? '',
      'Nhu cầu': v.need === 'Khác' && v.need_other ? `Khác: ${v.need_other}` : v.need,
      'Lô': v.lot,
      'Ngày': v.visit_date ?? '',
      'Giờ': v.visit_time ?? '',
      'Trạng thái': VISIT_STATUS_LABEL[v.status] ?? v.status,
      'Ghi chú admin': v.admin_note ?? '',
    }))
    downloadCsv('ebv-lich-xem-dat.csv', toCsv(rows, Object.keys(rows[0] ?? { 'Khách': '' })))
  }

  if (loading) {
    return (
      <main id="main" className="page">
        <p>Đang tải dữ liệu quản trị...</p>
      </main>
    )
  }

  return (
    <main id="main" className="page admin-page">
      <div className="sec-head">
        <div className="kicker">Quản trị · Chỉ admin</div>
        <h2>Trang quản trị Emerald Bao Vinh</h2>
        <p className="lead">Tổng quan tài khoản và lịch đặt xem đất của khách.</p>
      </div>
      {error ? <p className="field-error">{error}</p> : null}

      {stats ? (
        <div className="adm-stats">
          <div className="adm-stat">
            <b>{stats.users}</b>
            <span>Tổng số tài khoản</span>
          </div>
          <div className="adm-stat">
            <b>{Object.values(stats.site_visits).reduce((a, b) => a + b, 0)}</b>
            <span>Tổng số lịch đặt xem đất</span>
          </div>
          <div className="adm-stat">
            <b>{stats.site_visits.pending ?? 0}</b>
            <span>Lịch chờ xác nhận</span>
          </div>
          <div className="adm-stat">
            <b>{stats.site_visits.confirmed ?? 0}</b>
            <span>Lịch đã xác nhận</span>
          </div>
          <div className="adm-stat">
            <b>{stats.site_visits.cancelled ?? 0}</b>
            <span>Lịch đã hủy</span>
          </div>
          <div className="adm-stat">
            <b>{Object.values(stats.bookings).reduce((a, b) => a + b, 0)}</b>
            <span>Tổng booking giữ chỗ</span>
          </div>
        </div>
      ) : null}

      <section className="form-card adm-block">
        <h3>Danh sách lịch đặt xem đất</h3>
        <div className="adm-tools">
          <input
            type="search"
            value={visitQ}
            onChange={(e) => setVisitQ(e.target.value)}
            placeholder="Tìm theo họ tên, số điện thoại, email, lô…"
            aria-label="Tìm kiếm lịch đặt"
          />
          <select
            value={visitStatus}
            onChange={(e) =>
              setVisitStatus(e.target.value as typeof visitStatus)
            }
            aria-label="Lọc lịch theo trạng thái"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="pending">Chờ xác nhận</option>
            <option value="confirmed">Đã xác nhận</option>
            <option value="cancelled">Đã hủy</option>
          </select>
          <input
            type="date"
            value={visitDate}
            onChange={(e) => setVisitDate(e.target.value)}
            aria-label="Lọc lịch theo ngày xem đất"
          />
          <button type="button" className="btn btn-outline" onClick={exportVisits}>
            ⬇ Xuất danh sách lịch (CSV)
          </button>
        </div>
        <p className="adm-count" aria-live="polite">
          Đang hiện {filteredVisits.length} / {visits.length} lịch đặt.
        </p>
        <div>
          {filteredVisits.length === 0 ? (
            <p className="empty-note">
              Không có lịch đặt nào khớp bộ lọc. Thử xóa tìm kiếm hoặc đổi trạng thái / ngày.
            </p>
          ) : (
            filteredVisits.map((v) => (
              <div key={v.id} className="bk-row">
                <div className="bk-main">
                  <b>{v.customer_name}</b> — {v.phone}
                  <span>Email: {v.email || 'Chưa cung cấp'}</span>
                  <span>
                    {v.need === 'Khác' && v.need_other ? `Khác: ${v.need_other}` : v.need} · Lô/căn: {v.lot || 'Chưa chọn'}
                  </span>
                  <span>
                    Ngày xem:{' '}
                    {v.visit_date ? formatDate(v.visit_date) : 'Chưa chọn ngày'}
                    {v.visit_time ? ` · ${v.visit_time}` : ''}
                  </span>
                  {v.message ? <span>Ghi chú của khách: {v.message}</span> : null}
                  {v.admin_note ? (
                    <span className="adm-note">Ghi chú admin: {v.admin_note}</span>
                  ) : null}
                  <span>
                    Đặt lúc: {v.created_at ? formatDate(v.created_at.slice(0, 10)) : '—'}
                  </span>
                </div>
                <span className={statusChipClass(v.status)}>
                  {VISIT_STATUS_LABEL[v.status] ?? v.status}
                </span>
                <div className="bk-actions">
                  {v.status === 'pending' ? (
                    <button
                      type="button"
                      className="bk-confirm"
                      disabled={busy}
                      onClick={() => void handleVisitStatus(v, 'confirmed')}
                    >
                      Xác nhận
                    </button>
                  ) : null}
                  {v.status !== 'cancelled' ? (
                    <button
                      type="button"
                      className="bk-cancel"
                      disabled={busy}
                      onClick={() => void handleVisitStatus(v, 'cancelled')}
                    >
                      Hủy lịch
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      if (editVisit?.id === v.id) {
                        setEditVisit(null)
                      } else {
                        setEditVisit(v)
                        setEditDate(v.visit_date ?? '')
                        setEditTime(v.visit_time ?? '')
                        setEditStatus(v.status)
                        setEditNote(v.admin_note ?? '')
                      }
                    }}
                  >
                    {editVisit?.id === v.id ? 'Đóng sửa' : 'Sửa ngày/giờ & ghi chú'}
                  </button>
                </div>
                {editVisit?.id === v.id ? (
                  <div className="bk-edit">
                    <div className="row2">
                      <label>
                        Ngày hẹn gặp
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
                    <label>
                      Trạng thái lịch hẹn
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as VisitStatus)}
                      >
                        <option value="pending">Chờ xác nhận</option>
                        <option value="confirmed">Đã xác nhận</option>
                        <option value="cancelled">Đã hủy</option>
                      </select>
                    </label>
                    <label>
                      Ghi chú của admin
                      <textarea
                        rows={2}
                        value={editNote}
                        onChange={(e) => setEditNote(e.target.value)}
                        placeholder="Ví dụ: đã gọi xác nhận, khách đi 4 người…"
                      />
                    </label>
                    <div className="bk-actions">
                      <button
                        type="button"
                        className="bk-confirm"
                        disabled={busy}
                        onClick={handleVisitSave}
                      >
                        {busy ? 'Đang xử lý...' : 'Lưu thay đổi'}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>
      </section>

      <section className="form-card adm-block">
        <h3>Danh sách booking giữ chỗ</h3>
        <div className="adm-tools">
          <input
            type="search"
            value={bookingQ}
            onChange={(e) => setBookingQ(e.target.value)}
            placeholder="Tìm mã booking, tên, SĐT..."
            aria-label="Tìm booking"
          />
          <select
            value={bookingStatus}
            onChange={(e) =>
              setBookingStatus(e.target.value as typeof bookingStatus)
            }
            aria-label="Lọc booking theo trạng thái"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="pending">Chờ xác nhận</option>
            <option value="confirmed">Đã xác nhận</option>
            <option value="cancelled">Đã hủy</option>
            <option value="completed">Hoàn tất</option>
          </select>
        </div>
        <p className="adm-count" aria-live="polite">
          Đang hiện {filteredBookings.length} / {bookings.length} booking giữ chỗ.
        </p>
        <div>
          {filteredBookings.length === 0 ? (
            <p className="empty-note">Chưa có booking nào khớp.</p>
          ) : (
            filteredBookings.map((b) => (
              <div key={b.id} className="bk-row">
                <div className="bk-main">
                  <b>{b.code}</b> — {b.customer_name} · {b.phone}
                  <span>
                    Cọc giữ chỗ {formatVnd(b.amount)} · Chiết khấu {b.discount_percent}%
                  </span>
                  {b.note ? <span>Ghi chú: {b.note}</span> : null}
                  {b.admin_note ? (
                    <span className="adm-note">Ghi chú admin: {b.admin_note}</span>
                  ) : null}
                  <span>
                    Đặt lúc: {b.created_at ? formatDate(b.created_at.slice(0, 10)) : '—'}
                  </span>
                </div>
                <span className={statusChipClass(b.status)}>
                  {BOOKING_STATUS_LABEL[b.status] ?? b.status}
                </span>
                <div className="bk-actions">
                  {b.status === 'pending' ? (
                    <button
                      type="button"
                      className="bk-confirm"
                      disabled={busy}
                      onClick={() => void handleBookingStatus(b, 'confirmed')}
                    >
                      Xác nhận
                    </button>
                  ) : null}
                  {b.status !== 'cancelled' && b.status !== 'completed' ? (
                    <button
                      type="button"
                      className="bk-cancel"
                      disabled={busy}
                      onClick={() => void handleBookingStatus(b, 'cancelled')}
                    >
                      Hủy
                    </button>
                  ) : null}
                  {b.status === 'confirmed' ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleBookingStatus(b, 'completed')}
                    >
                      Hoàn tất
                    </button>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="form-card adm-block">
        <h3>Danh sách tài khoản</h3>
        <div className="adm-tools">
          <input
            type="search"
            value={userQ}
            onChange={(e) => setUserQ(e.target.value)}
            placeholder="Tìm theo họ tên, số điện thoại, email, địa chỉ, lô…"
            aria-label="Tìm kiếm tài khoản"
          />
          <select
            value={userRole}
            onChange={(e) => setUserRole(e.target.value as typeof userRole)}
            aria-label="Lọc tài khoản"
          >
            <option value="all">Tất cả tài khoản</option>
            <option value="admin">Chỉ Admin</option>
            <option value="user">Chỉ khách hàng</option>
            <option value="locked">Đang bị khóa</option>
            <option value="active">Đang hoạt động</option>
          </select>
          <button type="button" className="btn btn-outline" onClick={exportUsers}>
            ⬇ Xuất danh sách tài khoản (CSV)
          </button>
        </div>
        <p className="adm-count" aria-live="polite">
          Đang hiện {filteredUsers.length} / {users.length} tài khoản.
        </p>
        <div>
          {filteredUsers.length === 0 ? (
            <p className="empty-note">
              Không có tài khoản nào khớp bộ lọc. Thử xóa từ khóa tìm kiếm.
            </p>
          ) : (
            filteredUsers.map((u) => {
              const mine = visits.filter(
                (v) => v.user_id === u.id || v.phone === u.phone,
              )
              const isOpen = detailUser?.id === u.id
              return (
                <div key={u.id} className="bk-row">
                  <div className="bk-main">
                    <b>{u.name}</b> — {u.phone}
                    <span>
                      Email: {u.email || 'Chưa cung cấp'} · Địa chỉ:{' '}
                      {u.address || 'Chưa cung cấp'}
                    </span>
                    <span>
                      Ngày sinh: {u.dob ? formatDate(u.dob) : 'Chưa cung cấp'} · Nhu cầu mua:{' '}
                      {u.need ?? '—'} · Lô/căn quan tâm: {u.lot ?? 'Chưa chọn'}
                    </span>
                    <span>
                      Ngày đăng ký:{' '}
                      {u.created_at ? formatDate(u.created_at.slice(0, 10)) : '—'} · Đã đặt{' '}
                      {visitCountOf(u)} lịch
                    </span>
                  </div>
                  <span className={`role-chip${u.role === 'admin' ? ' is-admin' : ''}`}>
                    {u.role === 'admin' ? 'Admin' : 'Khách hàng'}
                  </span>
                  {u.locked ? <span className="lock-chip">Đã khóa</span> : null}
                  <div className="bk-actions">
                    <button
                      type="button"
                      onClick={() => {
                        setDetailUser(isOpen ? null : u)
                        setConfirmDelete(null)
                      }}
                    >
                      {isOpen ? 'Đóng chi tiết' : 'Chi tiết'}
                    </button>
                    <button
                      type="button"
                      disabled={busy || u.phone === 'admin'}
                      onClick={() =>
                        void handleUserPatch(u.id, {
                          role: u.role === 'admin' ? 'user' : 'admin',
                        })
                      }
                    >
                      Đổi vai trò
                    </button>
                    <button
                      type="button"
                      disabled={busy || u.phone === 'admin' || u.id === user.id}
                      onClick={() => void handleUserPatch(u.id, { locked: !u.locked })}
                    >
                      {u.locked ? 'Mở khóa' : 'Khóa'}
                    </button>
                    <button
                      type="button"
                      className={`bk-danger${confirmDelete === u.id ? ' arm' : ''}`}
                      disabled={busy || u.phone === 'admin' || u.id === user.id}
                      onClick={() => handleUserDelete(u)}
                    >
                      {confirmDelete === u.id ? 'Bấm nữa để xóa thật' : 'Xóa'}
                    </button>
                  </div>
                  {isOpen ? (
                    <div className="bk-detail">
                      <span>
                        <b>Họ tên:</b> {u.name} · <b>Số điện thoại:</b> {u.phone}
                      </span>
                      <span>
                        <b>Email:</b> {u.email || 'Chưa cung cấp'} · <b>Địa chỉ:</b>{' '}
                        {u.address || 'Chưa cung cấp'}
                      </span>
                      <span>
                        <b>Ngày sinh:</b> {u.dob ? formatDate(u.dob) : 'Chưa cung cấp'} ·{' '}
                        <b>Nhu cầu mua:</b> {u.need ?? '—'} · <b>Lô/căn quan tâm:</b>{' '}
                        {u.lot ?? 'Chưa chọn'}
                      </span>
                      <span>
                        <b>Vai trò:</b> {u.role === 'admin' ? 'Admin' : 'Khách hàng'} ·{' '}
                        <b>Trạng thái:</b> {u.locked ? 'Đã khóa' : 'Đang hoạt động'} ·{' '}
                        <b>Ngày đăng ký:</b>{' '}
                        {u.created_at ? formatDate(u.created_at.slice(0, 10)) : '—'}
                      </span>
                      <span>
                        <b>Lịch xem đất đã đặt ({mine.length}):</b>{' '}
                        {mine.length
                          ? mine
                              .map(
                                (b) =>
                                  `${b.need} — ${
                                    b.visit_date ? formatDate(b.visit_date) : 'chưa chọn ngày'
                                  } (${VISIT_STATUS_LABEL[b.status] ?? b.status})`,
                              )
                              .join(' · ')
                          : 'Chưa đặt lịch nào.'}
                      </span>
                      {u.phone === 'admin' ? (
                        <span>
                          Tài khoản admin gốc — không thể đổi vai trò, khóa hay xóa để tránh
                          mất quyền quản trị.
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              )
            })
          )}
        </div>
      </section>

      <section className="form-card">
        <h3>Quản lý lô đất ({lots.length})</h3>
        <div className="lot-table-wrap">
          <table className="lot-table">
            <thead>
              <tr>
                <th>Mã lô</th>
                <th>Diện tích</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {lots.map((lot) => (
                <tr key={lot.code}>
                  <td>
                    <strong>{lot.code}</strong>
                  </td>
                  <td>
                    {lot.area_min}–{lot.area_max} m² · {lot.floors} tầng
                  </td>
                  <td>
                    <select
                      value={lot.status}
                      disabled={busy}
                      onChange={(e) =>
                        void handleLotStatus(lot, e.target.value as Lot['status'])
                      }
                      aria-label={`Trạng thái lô ${lot.code}`}
                    >
                      {(Object.keys(LOT_STATUS_LABEL) as Lot['status'][]).map((s) => (
                        <option key={s} value={s}>
                          {LOT_STATUS_LABEL[s]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="bk-danger"
                      disabled={busy}
                      onClick={() => handleLotDelete(lot)}
                    >
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="card-line">
          Không hiển thị giá lô ở đây — giá từng lô khách liên hệ {SITE.contactName} (
          {SITE.hotline}).
        </p>
      </section>
    </main>
  )
}
