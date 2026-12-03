/**
 * Client gọi API backend Emerald Bao Vinh (server/ — Node + Express).
 *
 * Bám đúng mẫu camping-shop (app/src/lib/api.ts):
 * - Mọi hàm ném lỗi khi API không chạy được; nơi gọi PHẢI bắt lỗi và
 *   dùng dữ liệu local (lib/localStore.ts) như web cũ.
 * - Token JWT lưu ở localStorage key 'ebv_token'.
 * - Base URL: `import.meta.env.VITE_API_URL`; local mặc định
 *   http://localhost:3001, production mặc định Vercel
 *   https://emerald-bao-vinh.vercel.app.
 *
 * LƯU Ý TIMEOUT (kiểm thử API 2026-12-03): khi backend chạy chế độ
 * fallback (chưa có MySQL), lần gọi đầu sau khi server khởi động có thể
 * mất vài giây do server thử nối DB. Mọi fetch ở đây dùng timeout 10s
 * (AbortController) để nút bấm không treo im lặng; các form hiển thị
 * spinner + "Đang xử lý..." trong lúc chờ (xem components/SubmitButton).
 */
export const API_BASE_URL =
  import.meta.env.VITE_API_URL?.trim() ||
  (import.meta.env.PROD
    ? 'https://emerald-bao-vinh.vercel.app'
    : 'http://localhost:3001')

export const API_TOKEN_KEY = 'ebv_token'

/** Timeout cho mỗi lần gọi API — 10 giây (xem chú thích đầu file). */
export const FETCH_TIMEOUT_MS = 10_000

export class ApiError extends Error {
  status: number
  timedOut: boolean
  constructor(status: number, message: string, timedOut = false) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.timedOut = timedOut
  }
}

let cachedAvailable: boolean | null = null

export async function isApiAvailable(): Promise<boolean> {
  if (cachedAvailable !== null) return cachedAvailable
  try {
    const data = await apiFetch<{ ok: boolean }>('/api/health', {}, 5000)
    cachedAvailable = Boolean(data.ok)
  } catch {
    cachedAvailable = false
  }
  return cachedAvailable
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(API_TOKEN_KEY)
  } catch {
    return null
  }
}

export function saveToken(token: string): void {
  try {
    localStorage.setItem(API_TOKEN_KEY, token)
  } catch {
    // Bỏ qua: phiên chỉ mất khi tải lại trang.
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(API_TOKEN_KEY)
  } catch {
    // Bỏ qua.
  }
}

/** Fetch có timeout: quá FETCH_TIMEOUT_MS thì hủy và ném ApiError timedOut. */
async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } catch (err) {
    if (controller.signal.aborted) {
      throw new ApiError(
        0,
        'API phản hồi chậm (quá 10 giây) — backend có thể đang khởi động lại, vui lòng thử lại.',
        true,
      )
    }
    throw err
  } finally {
    window.clearTimeout(timer)
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  timeoutMs: number = FETCH_TIMEOUT_MS,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  let res: Response
  try {
    res = await fetchWithTimeout(`${API_BASE_URL}${path}`, { ...options, headers }, timeoutMs)
  } catch (err) {
    if (err instanceof ApiError) throw err
    cachedAvailable = false
    throw new ApiError(0, 'Không kết nối được tới API (backend chưa chạy?).')
  }
  let json: unknown = null
  try {
    json = await res.json()
  } catch {
    // Body không phải JSON.
  }
  if (!res.ok) {
    const message =
      (json as { error?: string } | null)?.error ??
      `API lỗi (HTTP ${res.status}).`
    throw new ApiError(res.status, message)
  }
  return (json as { data: T }).data
}

// ---------------------------------------------------------------------------
// Kiểu dữ liệu (khớp server/src/app.js)
// ---------------------------------------------------------------------------

export type Role = 'user' | 'admin'
export type VisitStatus = 'pending' | 'confirmed' | 'cancelled'
export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed'
export type LotStatus = 'available' | 'reserved' | 'sold' | 'updating'

export interface User {
  id: number
  name: string
  email: string | null
  phone: string
  role: Role
  address?: string | null
  dob?: string | null
  need?: string | null
  lot?: string | null
  locked?: number | boolean
  created_at?: string
}

export interface Lot {
  id: number
  code: string
  group: string
  area_min: number | null
  area_max: number | null
  build_area: number | null
  floors: number | null
  direction: string | null
  status: LotStatus
  description?: string | null
}

export interface SiteVisit {
  id: number
  user_id: number | null
  customer_name: string
  phone: string
  email?: string | null
  need: string
  need_other?: string | null
  lot: string
  visit_date: string | null
  visit_time: string | null
  message?: string | null
  admin_note?: string | null
  status: VisitStatus
  created_at?: string
}

export interface Booking {
  id: number
  code: string
  user_id: number | null
  lot_id: number | null
  customer_name: string
  phone: string
  email?: string | null
  amount: number
  discount_percent: number
  discount_amount: number | null
  status: BookingStatus
  note?: string | null
  admin_note?: string | null
  created_at?: string
}

export interface AdminStats {
  users: number
  site_visits: Record<string, number>
  bookings: Record<string, number>
  lots: Record<string, number>
}

// ---------------------------------------------------------------------------
// Lô đất
// ---------------------------------------------------------------------------

export async function getLots(query: {
  q?: string
  group?: string
  status?: string
} = {}): Promise<Lot[]> {
  const params = new URLSearchParams()
  if (query.q) params.set('q', query.q)
  if (query.group) params.set('group', query.group)
  if (query.status) params.set('status', query.status)
  const qs = params.toString()
  return apiFetch<Lot[]>(`/api/lots${qs ? `?${qs}` : ''}`)
}

export async function getLot(code: string): Promise<Lot> {
  return apiFetch<Lot>(`/api/lots/${encodeURIComponent(code.toUpperCase())}`)
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export interface AuthResult {
  user: User
  token: string
}

export async function loginApi(
  identifier: string,
  password: string,
): Promise<{ user: User; token: string; demo?: boolean }> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/api/auth/login`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    },
    FETCH_TIMEOUT_MS,
  ).catch((err: unknown) => {
    if (err instanceof ApiError) throw err
    cachedAvailable = false
    throw new ApiError(0, 'Không kết nối được tới API (backend chưa chạy?).')
  })
  const json = (await res.json().catch(() => null)) as {
    data?: AuthResult
    demo?: boolean
    error?: string
  } | null
  if (!res.ok || !json?.data) {
    throw new ApiError(res.status, json?.error ?? `Đăng nhập lỗi (HTTP ${res.status}).`)
  }
  saveToken(json.data.token)
  return { ...json.data, demo: json.demo ?? false }
}

export async function registerApi(input: {
  name: string
  email: string
  phone: string
  password: string
  confirm_password: string
  terms_accepted: boolean
  address?: string | null
  dob?: string | null
  need?: string | null
  lot?: string | null
}): Promise<AuthResult> {
  const data = await apiFetch<AuthResult>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  saveToken(data.token)
  return data
}

export async function getMeApi(): Promise<User> {
  return apiFetch<User>('/api/auth/me')
}

export async function changePasswordApi(
  currentPassword: string,
  newPassword: string,
): Promise<{ changed: boolean }> {
  return apiFetch<{ changed: boolean }>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
    }),
  })
}

// ---------------------------------------------------------------------------
// Lịch xem đất
// ---------------------------------------------------------------------------

export interface CreateVisitInput {
  need?: string
  need_other?: string | null
  lot?: string
  date?: string | null
  time?: string | null
  msg?: string | null
  customer_name?: string
  phone?: string
  email?: string | null
}

export async function createSiteVisitApi(input: CreateVisitInput): Promise<SiteVisit> {
  return apiFetch<SiteVisit>('/api/site-visits', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function getMySiteVisitsApi(): Promise<SiteVisit[]> {
  return apiFetch<SiteVisit[]>('/api/site-visits/mine')
}

export async function updateSiteVisitApi(
  id: number,
  patch: Partial<CreateVisitInput> & { status?: VisitStatus },
): Promise<SiteVisit> {
  return apiFetch<SiteVisit>(`/api/site-visits/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

// ---------------------------------------------------------------------------
// Booking giữ chỗ (50 triệu, CK 2%)
// ---------------------------------------------------------------------------

export async function createBookingApi(input: {
  lot_code?: string
  customer_name?: string
  phone?: string
  email?: string | null
  note?: string | null
}): Promise<Booking> {
  return apiFetch<Booking>('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function getMyBookingsApi(): Promise<Booking[]> {
  return apiFetch<Booking[]>('/api/bookings/mine')
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export async function getAdminStatsApi(): Promise<AdminStats> {
  return apiFetch<AdminStats>('/api/admin/stats')
}

export async function getAdminUsersApi(query: {
  q?: string
  role?: string
} = {}): Promise<User[]> {
  const params = new URLSearchParams()
  if (query.q) params.set('q', query.q)
  if (query.role) params.set('role', query.role)
  const qs = params.toString()
  return apiFetch<User[]>(`/api/admin/users${qs ? `?${qs}` : ''}`)
}

export async function updateAdminUserApi(
  id: number,
  patch: { role?: Role; locked?: boolean | number },
): Promise<User> {
  return apiFetch<User>(`/api/admin/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export async function deleteAdminUserApi(id: number): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/api/admin/users/${id}`, {
    method: 'DELETE',
  })
}

export async function getAdminSiteVisitsApi(query: {
  q?: string
  status?: string
  date?: string
} = {}): Promise<SiteVisit[]> {
  const params = new URLSearchParams()
  if (query.q) params.set('q', query.q)
  if (query.status) params.set('status', query.status)
  if (query.date) params.set('date', query.date)
  const qs = params.toString()
  return apiFetch<SiteVisit[]>(`/api/admin/site-visits${qs ? `?${qs}` : ''}`)
}

export async function updateAdminSiteVisitApi(
  id: number,
  patch: {
    date?: string | null
    time?: string | null
    status?: VisitStatus
    admin_note?: string | null
  },
): Promise<SiteVisit> {
  return apiFetch<SiteVisit>(`/api/admin/site-visits/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export async function getAdminBookingsApi(query: {
  q?: string
  status?: string
} = {}): Promise<Booking[]> {
  const params = new URLSearchParams()
  if (query.q) params.set('q', query.q)
  if (query.status) params.set('status', query.status)
  const qs = params.toString()
  return apiFetch<Booking[]>(`/api/admin/bookings${qs ? `?${qs}` : ''}`)
}

export async function updateAdminBookingApi(
  id: number,
  patch: { status?: BookingStatus; admin_note?: string | null },
): Promise<Booking> {
  return apiFetch<Booking>(`/api/admin/bookings/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export async function getAdminLotsApi(): Promise<Lot[]> {
  return apiFetch<Lot[]>('/api/admin/lots')
}

export async function createAdminLotApi(input: Partial<Lot>): Promise<Lot> {
  return apiFetch<Lot>('/api/admin/lots', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateAdminLotApi(id: number, patch: Partial<Lot>): Promise<Lot> {
  return apiFetch<Lot>(`/api/admin/lots/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export async function deleteAdminLotApi(id: number): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/api/admin/lots/${id}`, {
    method: 'DELETE',
  })
}
