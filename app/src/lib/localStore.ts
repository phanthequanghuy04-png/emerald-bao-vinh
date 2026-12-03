/**
 * Fallback localStorage khi API chưa chạy — giữ nguyên hình dạng dữ liệu
 * của web tĩnh cũ để dữ liệu local cũ vẫn dùng được:
 * - 'ebv_accounts' — tài khoản (hash mật khẩu SHA-256 của 'ebv|phone|pw',
 *   cùng cách băm với web cũ; tài khoản seed admin/test dùng mật khẩu
 *   demo '123456', khớp quy ước mật khẩu demo của backend fallback).
 * - 'ebv_session' — phiên đăng nhập local { phone }.
 * - 'ebv_bookings' — booking giữ chỗ.
 * - 'ebv_visits' — lịch xem đất (web cũ gộp chung vào booking; tách riêng
 *   cho rõ, chỉ dùng khi fallback).
 *
 * LƯU Ý: mật khẩu plaintext của tài khoản seed trong web cũ không còn
 * tra được (chỉ còn hash), nên seed local ở đây đặt lại mật khẩu demo
 * '123456' cho cả admin (tên đăng nhập 'admin') và Khách Test
 * (0900000001 / test@emeraldbaovinh.vn). Khi backend chạy, đăng nhập
 * dùng tài khoản trong DB, không dùng seed này.
 */
import type { Booking, Lot, SiteVisit, User } from './api'

export const LS_ACCOUNTS = 'ebv_accounts'
export const LS_SESSION = 'ebv_session'
export const LS_BOOKINGS = 'ebv_bookings'
export const LS_VISITS = 'ebv_visits'

export const DEMO_PASSWORD = '123456'

export interface LocalAccount {
  name: string
  phone: string
  email?: string | null
  passHash: string
  role: 'user' | 'admin'
  address?: string | null
  dob?: string | null
  need?: string | null
  lot?: string | null
  locked?: boolean
  createdAt: string
}

function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key)
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}

function store(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Bỏ qua khi bộ nhớ đầy / bị chặn.
  }
}

function fnvHash(s: string): string {
  let h1 = 0x811c9dc5
  let h2 = 0x01000193
  for (let i = 0; i < s.length; i++) {
    h1 = Math.imul(h1 ^ s.charCodeAt(i), 0x01000193)
    h2 = Math.imul(h2 + s.charCodeAt(i), 0x85ebca6b)
  }
  return `fnv${`0000000${(h1 >>> 0).toString(16)}`.slice(-8)}${`0000000${(h2 >>> 0).toString(16)}`.slice(-8)}`
}

/** Cùng cách băm với web cũ: SHA-256('ebv|phone|password'), fallback FNV. */
export async function hashPass(phone: string, pw: string): Promise<string> {
  const s = `ebv|${phone}|${pw}`
  try {
    if (window.crypto?.subtle && window.TextEncoder) {
      const buf = await window.crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(s),
      )
      return Array.from(new Uint8Array(buf))
        .map((b) => `0${b.toString(16)}`.slice(-2))
        .join('')
    }
  } catch {
    // Rơi xuống FNV như web cũ.
  }
  return fnvHash(s)
}

export function getLocalAccounts(): LocalAccount[] {
  return load<LocalAccount[]>(LS_ACCOUNTS, [])
}

/** Seed tài khoản admin/test nếu chưa có (mật khẩu demo '123456'). */
export async function ensureLocalSeed(): Promise<LocalAccount[]> {
  const accounts = getLocalAccounts()
  let changed = false
  if (!accounts.some((a) => a.phone === 'admin')) {
    accounts.push({
      name: 'Quản trị viên',
      phone: 'admin',
      email: 'admin@emeraldbaovinh.vn',
      passHash: await hashPass('admin', DEMO_PASSWORD),
      role: 'admin',
      createdAt: new Date().toISOString(),
    })
    changed = true
  }
  if (!accounts.some((a) => a.phone === '0900000001')) {
    accounts.push({
      name: 'Khách Test',
      phone: '0900000001',
      email: 'test@emeraldbaovinh.vn',
      passHash: await hashPass('0900000001', DEMO_PASSWORD),
      role: 'user',
      need: 'Để ở',
      lot: 'LK05',
      createdAt: new Date().toISOString(),
    })
    changed = true
  }
  if (changed) store(LS_ACCOUNTS, accounts)
  return accounts
}

export function localAccountToUser(a: LocalAccount, id: number): User {
  return {
    id,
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
  }
}

export async function localLogin(
  identifier: string,
  password: string,
): Promise<User | null> {
  const accounts = await ensureLocalSeed()
  const idn = identifier.trim().toLowerCase()
  const idx = accounts.findIndex((a) =>
    idn.includes('@')
      ? (a.email ?? '').toLowerCase() === idn
      : a.phone.replace(/[\s.]/g, '') === idn.replace(/[\s.]/g, ''),
  )
  if (idx < 0) return null
  const acc = accounts[idx]
  if (acc.locked) throw new Error('Tài khoản này đã bị khóa. Vui lòng liên hệ Em Hà 0935 059 036 để được mở lại.')
  const hash = await hashPass(acc.phone, password)
  if (hash !== acc.passHash) return null
  store(LS_SESSION, { phone: acc.phone })
  return localAccountToUser(acc, idx + 1)
}

export async function localRegister(input: {
  name: string
  phone: string
  email: string
  password: string
  address?: string | null
  dob?: string | null
  need?: string | null
  lot?: string | null
}): Promise<User> {
  const accounts = await ensureLocalSeed()
  const phone = input.phone.replace(/[\s-]/g, '')
  if (accounts.some((a) => a.phone === phone)) {
    throw new Error('Số điện thoại này đã có tài khoản — hãy đăng nhập.')
  }
  if (accounts.some((a) => (a.email ?? '').toLowerCase() === input.email.toLowerCase())) {
    throw new Error('Email này đã được đăng ký. Vui lòng dùng email khác hoặc đăng nhập.')
  }
  const acc: LocalAccount = {
    name: input.name.trim(),
    phone,
    email: input.email.trim().toLowerCase(),
    passHash: await hashPass(phone, input.password),
    role: 'user',
    address: input.address ?? null,
    dob: input.dob ?? null,
    need: input.need ?? null,
    lot: input.lot ?? null,
    createdAt: new Date().toISOString(),
  }
  accounts.push(acc)
  store(LS_ACCOUNTS, accounts)
  store(LS_SESSION, { phone: acc.phone })
  return localAccountToUser(acc, accounts.length)
}

export function localLogout(): void {
  try {
    localStorage.removeItem(LS_SESSION)
  } catch {
    // Bỏ qua.
  }
}

export function getLocalSessionUser(): User | null {
  try {
    const s = load<{ phone?: string } | null>(LS_SESSION, null)
    if (!s?.phone) return null
    const accounts = getLocalAccounts()
    const idx = accounts.findIndex((a) => a.phone === s.phone)
    if (idx < 0) return null
    return localAccountToUser(accounts[idx], idx + 1)
  } catch {
    return null
  }
}

export async function localChangePassword(
  user: User,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const accounts = getLocalAccounts()
  const idx = accounts.findIndex((a) => a.phone === user.phone)
  if (idx < 0) throw new Error('Không tìm thấy tài khoản.')
  const hash = await hashPass(accounts[idx].phone, currentPassword)
  if (hash !== accounts[idx].passHash) {
    throw new Error('Mật khẩu hiện tại chưa đúng.')
  }
  accounts[idx] = {
    ...accounts[idx],
    passHash: await hashPass(accounts[idx].phone, newPassword),
  }
  store(LS_ACCOUNTS, accounts)
}

// --- Lịch xem đất local ----------------------------------------------------

export function getLocalVisits(userId?: number): SiteVisit[] {
  const all = load<SiteVisit[]>(LS_VISITS, [])
  if (userId === undefined) return all
  return all.filter((v) => v.user_id === userId)
}

export function createLocalVisit(
  user: User,
  input: { need?: string; need_other?: string | null; lot?: string; date?: string | null; time?: string | null; msg?: string | null },
): SiteVisit {
  const all = load<SiteVisit[]>(LS_VISITS, [])
  const visit: SiteVisit = {
    id: Date.now(),
    user_id: user.id,
    customer_name: user.name,
    phone: user.phone,
    email: user.email,
    need: input.need || 'Đặt lịch xem đất',
    need_other: input.need_other ?? null,
    lot: input.lot || 'Chưa chọn lô cụ thể',
    visit_date: input.date ?? null,
    visit_time: input.time ?? null,
    message: input.msg ?? null,
    admin_note: null,
    status: 'pending',
    created_at: new Date().toISOString(),
  }
  all.unshift(visit)
  store(LS_VISITS, all)
  return visit
}

export function updateLocalVisit(
  id: number,
  patch: Partial<SiteVisit>,
): SiteVisit | null {
  const all = load<SiteVisit[]>(LS_VISITS, [])
  const idx = all.findIndex((v) => v.id === id)
  if (idx < 0) return null
  all[idx] = { ...all[idx], ...patch }
  store(LS_VISITS, all)
  return all[idx]
}

// --- Booking giữ chỗ local ---------------------------------------------------

export function getLocalBookings(userId?: number): Booking[] {
  const all = load<Booking[]>(LS_BOOKINGS, [])
  if (userId === undefined) return all
  return all.filter((b) => b.user_id === userId)
}

export function createLocalBooking(
  user: User,
  input: { lot_code?: string; note?: string | null },
  lotId: number | null,
): Booking {
  const all = load<Booking[]>(LS_BOOKINGS, [])
  const id = Date.now()
  const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const booking: Booking = {
    id,
    code: `EBV-${ymd}-${String(all.length + 1).padStart(4, '0')}`,
    user_id: user.id,
    lot_id: lotId,
    customer_name: user.name,
    phone: user.phone,
    email: user.email,
    amount: 50_000_000,
    discount_percent: 2,
    discount_amount: null,
    status: 'pending',
    note: input.note ?? null,
    admin_note: null,
    created_at: new Date().toISOString(),
  }
  all.unshift(booking)
  store(LS_BOOKINGS, all)
  return booking
}

export function updateLocalBooking(
  id: number,
  patch: Partial<Booking>,
): Booking | null {
  const all = load<Booking[]>(LS_BOOKINGS, [])
  const idx = all.findIndex((b) => b.id === id)
  if (idx < 0) return null
  all[idx] = { ...all[idx], ...patch }
  store(LS_BOOKINGS, all)
  return all[idx]
}

// --- Quỹ căn local (khớp seed backend) --------------------------------------

export function getLocalLots(): Lot[] {
  const codes: string[] = [
    ...[7, 8, 9, 10, 11, 12, 13].map((n) => `LK05-${String(n).padStart(2, '0')}`),
    ...[16, 17, 18, 19, 20, 21, 22].map((n) => `LK05-${String(n).padStart(2, '0')}`),
    ...[2, 3, 4].map((n) => `LK13-${String(n).padStart(2, '0')}`),
  ]
  return codes.map((code, i) => ({
    id: i + 1,
    code,
    group: code.slice(0, 4),
    area_min: 133,
    area_max: 148,
    build_area: 256.07,
    floors: 3,
    direction: null,
    status: 'updating' as const,
    description:
      'Nhà liền kề T1 — nhà thô 3 tầng, 4 phòng ngủ, 4 WC, gara ô tô riêng trong nhà.',
  }))
}
