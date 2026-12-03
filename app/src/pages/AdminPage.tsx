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
import type { AdminStats, Booking, Lot, SiteVisit, User } from '../lib/api'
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
  const [userRole, setUserRole] = useState<'all' | 'admin' | 'user' | 'locked'>('all')
  const [visitQ, setVisitQ] = useState('')
  const [visitStatus, setVisitStatus] = useState<'all' | 'pending' | 'confirmed' | 'cancelled'>('all')
  const [visitDate, setVisitDate] = useState('')
  const [bookingQ, setBookingQ] = useState('')
  const [bookingStatus, setBookingStatus] = useState<'all' | 'pending' | 'confirmed' | 'cancelled' | 'completed'>('all')
  const [detailUser, setDetailUser] = useState<User | null>(null)
  const [editVisit, setEditVisit] = useState<SiteVisit | null>(null)
  const [editDate, setEditDate] = useState('')
  const [editTime, setEditTime] = useState('')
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
      return `${v.customer_name} ${v.phone} ${v.email ?? ''} ${v.lot} ${v.need}`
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

  if (!user || user.role !== 'admin') {
    return (
      <main id="main" className="page">
        <div className="glass">
          <h1>Trang này chỉ dành cho admin</h1>
          <p>Vui lòng đăng nhập bằng tài khoản admin để xem.</p>
          <Link to="/dang-nhap" className="btn-primary">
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
    if (!window.confirm(`Xóa hẳn tài khoản ${u.name} (${u.phone})?`)) return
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
        admin_note: editNote || null,
      }
      if (isApi) {
        await updateAdminSiteVisitApi(editVisit.id, patch)
      } else {
        updateLocalVisit(editVisit.id, {
          visit_date: patch.date,
          visit_time: patch.time,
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
      'Nhu cầu': v.need,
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
      <div className="profile-head">
        <h1>🛡️ Khu vực Admin</h1>
        <p className="muted">
          Quản trị · Chỉ admin — Trang quản trị Emerald Bao Vinh. Tổng quan tài khoản và
          lịch đặt xem đất của khách.
          {!isApi ? (
            <>
              {' '}
              (Đang dùng dữ liệu lưu trên máy — backend chưa chạy.)
            </>
          ) : null}
        </p>
      </div>
      {error ? <p className="field-error">{error}</p> : null}

      {stats ? (
        <div className="card-grid admin-stats">
          <div className="glass mini-card">
            <strong className="big-num">{stats.users}</strong>
            <span>Tổng số tài khoản</span>
          </div>
          <div className="glass mini-card">
            <strong className="big-num">
              {Object.values(stats.site_visits).reduce((a, b) => a + b, 0)}
            </strong>
            <span>Tổng số lịch đặt xem đất</span>
          </div>
          <div className="glass mini-card">
            <strong className="big-num">{stats.site_visits.pending ?? 0}</strong>
            <span>Lịch chờ xác nhận</span>
          </div>
          <div className="glass mini-card">
            <strong className="big-num">{stats.site_visits.confirmed ?? 0}</strong>
            <span>Lịch đã xác nhận</span>
          </div>
          <div className="glass mini-card">
            <strong className="big-num">{stats.site_visits.cancelled ?? 0}</strong>
            <span>Lịch đã hủy</span>
          </div>
          <div className="glass mini-card">
            <strong className="big-num">
              {Object.values(stats.bookings).reduce((a, b) => a + b, 0)}
            </strong>
            <span>Tổng booking giữ chỗ</span>
          </div>
        </div>
      ) : null}

      <section className="glass">
        <h2>Danh sách lịch đặt xem đất ({filteredVisits.length})</h2>
        <div className="filter-bar">
          <input
            type="search"
            value={visitQ}
            onChange={(e) => setVisitQ(e.target.value)}
            placeholder="Tìm tên, SĐT, email, lô..."
            aria-label="Tìm lịch xem đất"
          />
          <select
            value={visitStatus}
            onChange={(e) =>
              setVisitStatus(e.target.value as typeof visitStatus)
            }
            aria-label="Lọc theo trạng thái"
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
            aria-label="Lọc theo ngày"
          />
          <button type="button" className="btn-ghost" onClick={exportVisits}>
            ⬇ Xuất danh sách lịch (CSV)
          </button>
        </div>
        <div className="lot-table-wrap">
          <table className="lot-table">
            <thead>
              <tr>
                <th>Khách</th>
                <th>Nhu cầu / Lô</th>
                <th>Ngày · Giờ</th>
                <th>Trạng thái</th>
                <th>Ghi chú admin</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredVisits.map((v) => (
                <tr key={v.id}>
                  <td>
                    <strong>{v.customer_name}</strong>
                    <br />
                    <span className="muted small">{v.phone}</span>
                  </td>
                  <td>
                    {v.need}
                    <br />
                    <span className="muted small">{v.lot}</span>
                  </td>
                  <td>
                    {formatDate(v.visit_date)}
                    {v.visit_time ? ` · ${v.visit_time}` : ''}
                  </td>
                  <td>
                    <span className={`status-pill st-${v.status}`}>
                      {VISIT_STATUS_LABEL[v.status] ?? v.status}
                    </span>
                  </td>
                  <td>{v.admin_note ?? '—'}</td>
                  <td>
                    <div className="row-actions">
                      {v.status === 'pending' ? (
                        <button
                          type="button"
                          className="btn-ghost small"
                          disabled={busy}
                          onClick={() => void handleVisitStatus(v, 'confirmed')}
                        >
                          Xác nhận
                        </button>
                      ) : null}
                      {v.status !== 'cancelled' ? (
                        <button
                          type="button"
                          className="btn-ghost small danger"
                          disabled={busy}
                          onClick={() => void handleVisitStatus(v, 'cancelled')}
                        >
                          Hủy
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="btn-ghost small"
                        onClick={() => {
                          setEditVisit(v)
                          setEditDate(v.visit_date ?? '')
                          setEditTime(v.visit_time ?? '')
                          setEditNote(v.admin_note ?? '')
                        }}
                      >
                        Đổi ngày giờ / ghi chú
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredVisits.length === 0 ? <p className="muted">Chưa có lịch nào khớp.</p> : null}
        </div>
        {editVisit ? (
          <div className="glass edit-box">
            <h3>
              Đổi lịch: {editVisit.customer_name} — {editVisit.lot}
            </h3>
            <div className="form-2col">
              <label className="field">
                <span>Ngày</span>
                <input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} />
              </label>
              <label className="field">
                <span>Giờ</span>
                <input type="time" value={editTime} onChange={(e) => setEditTime(e.target.value)} />
              </label>
            </div>
            <label className="field">
              <span>Ghi chú admin</span>
              <input
                type="text"
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                placeholder="VD: đã gọi xác nhận, khách đến lúc 9h30..."
              />
            </label>
            <div className="form-actions">
              <button type="button" className="btn-primary" disabled={busy} onClick={handleVisitSave}>
                {busy ? 'Đang xử lý...' : 'Lưu'}
              </button>
              <button type="button" className="btn-ghost" onClick={() => setEditVisit(null)}>
                Hủy
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <section className="glass">
        <h2>Danh sách booking giữ chỗ ({filteredBookings.length})</h2>
        <div className="filter-bar">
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
        <div className="lot-table-wrap">
          <table className="lot-table">
            <thead>
              <tr>
                <th>Mã</th>
                <th>Khách</th>
                <th>Cọc · CK</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((b) => (
                <tr key={b.id}>
                  <td>
                    <strong>{b.code}</strong>
                  </td>
                  <td>
                    {b.customer_name}
                    <br />
                    <span className="muted small">{b.phone}</span>
                  </td>
                  <td>
                    {formatVnd(b.amount)} · CK {b.discount_percent}%
                  </td>
                  <td>
                    <span className={`status-pill st-${b.status}`}>
                      {BOOKING_STATUS_LABEL[b.status] ?? b.status}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      {b.status === 'pending' ? (
                        <button
                          type="button"
                          className="btn-ghost small"
                          disabled={busy}
                          onClick={() => void handleBookingStatus(b, 'confirmed')}
                        >
                          Xác nhận
                        </button>
                      ) : null}
                      {b.status !== 'cancelled' && b.status !== 'completed' ? (
                        <button
                          type="button"
                          className="btn-ghost small danger"
                          disabled={busy}
                          onClick={() => void handleBookingStatus(b, 'cancelled')}
                        >
                          Hủy
                        </button>
                      ) : null}
                      {b.status === 'confirmed' ? (
                        <button
                          type="button"
                          className="btn-ghost small"
                          disabled={busy}
                          onClick={() => void handleBookingStatus(b, 'completed')}
                        >
                          Hoàn tất
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredBookings.length === 0 ? <p className="muted">Chưa có booking nào khớp.</p> : null}
        </div>
      </section>

      <section className="glass">
        <h2>Danh sách tài khoản ({filteredUsers.length})</h2>
        <div className="filter-bar">
          <input
            type="search"
            value={userQ}
            onChange={(e) => setUserQ(e.target.value)}
            placeholder="Tìm tên, SĐT, email, nhu cầu, lô..."
            aria-label="Tìm tài khoản"
          />
          <div className="chip-row" role="group" aria-label="Lọc tài khoản">
            {(
              [
                ['all', 'Tất cả tài khoản'],
                ['admin', 'Chỉ Admin'],
                ['user', 'Chỉ khách hàng'],
                ['locked', 'Đang bị khóa'],
              ] as [typeof userRole, string][]
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                className={`chip${userRole === v ? ' on' : ''}`}
                aria-pressed={userRole === v}
                onClick={() => setUserRole(v)}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" className="btn-ghost" onClick={exportUsers}>
            ⬇ Xuất danh sách tài khoản (CSV)
          </button>
        </div>
        <div className="lot-table-wrap">
          <table className="lot-table">
            <thead>
              <tr>
                <th>Tài khoản</th>
                <th>Liên hệ</th>
                <th>Nhu cầu / Lô</th>
                <th>Vai trò</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.name}</strong>
                    {u.locked ? <span className="status-pill st-cancelled">Đã khóa</span> : null}
                  </td>
                  <td>
                    {u.phone}
                    <br />
                    <span className="muted small">{u.email ?? '—'}</span>
                  </td>
                  <td>
                    {u.need ?? '—'} / {u.lot ?? '—'}
                  </td>
                  <td>{u.role === 'admin' ? 'Admin' : 'Khách hàng'}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn-ghost small"
                        onClick={() => setDetailUser(u)}
                      >
                        Xem chi tiết
                      </button>
                      <button
                        type="button"
                        className="btn-ghost small"
                        disabled={busy || u.phone === 'admin'}
                        onClick={() =>
                          void handleUserPatch(u.id, {
                            role: u.role === 'admin' ? 'user' : 'admin',
                          })
                        }
                      >
                        {u.role === 'admin' ? 'Xuống user' : 'Lên admin'}
                      </button>
                      <button
                        type="button"
                        className="btn-ghost small"
                        disabled={busy || u.phone === 'admin' || u.id === user.id}
                        onClick={() => void handleUserPatch(u.id, { locked: !u.locked })}
                      >
                        {u.locked ? 'Mở khóa' : 'Khóa'}
                      </button>
                      <button
                        type="button"
                        className="btn-ghost small danger"
                        disabled={busy || u.phone === 'admin' || u.id === user.id}
                        onClick={() => handleUserDelete(u)}
                      >
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredUsers.length === 0 ? <p className="muted">Chưa có tài khoản nào khớp.</p> : null}
        </div>
        {detailUser ? (
          <div className="glass edit-box">
            <h3>Chi tiết tài khoản — {detailUser.name}</h3>
            <dl className="summary">
              <div>
                <dt>Số điện thoại</dt>
                <dd>{detailUser.phone}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{detailUser.email ?? '—'}</dd>
              </div>
              <div>
                <dt>Địa chỉ</dt>
                <dd>{detailUser.address ?? '—'}</dd>
              </div>
              <div>
                <dt>Ngày sinh</dt>
                <dd>{detailUser.dob ? formatDate(detailUser.dob) : '—'}</dd>
              </div>
              <div>
                <dt>Nhu cầu mua</dt>
                <dd>{detailUser.need ?? '—'}</dd>
              </div>
              <div>
                <dt>Lô quan tâm</dt>
                <dd>{detailUser.lot ?? '—'}</dd>
              </div>
              <div>
                <dt>Vai trò</dt>
                <dd>{detailUser.role === 'admin' ? 'Admin' : 'Khách hàng'}</dd>
              </div>
            </dl>
            <button type="button" className="btn-ghost" onClick={() => setDetailUser(null)}>
              Đóng
            </button>
          </div>
        ) : null}
      </section>

      <section className="glass">
        <h2>Quản lý lô đất ({lots.length})</h2>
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
                      className="btn-ghost small danger"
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
        <p className="muted small">
          Không hiển thị giá lô ở đây — giá từng lô khách liên hệ {SITE.contactName} (
          {SITE.hotline}).
        </p>
      </section>
    </main>
  )
}
