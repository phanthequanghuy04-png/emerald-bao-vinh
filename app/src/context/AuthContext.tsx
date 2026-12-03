import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import {
  ApiError,
  changePasswordApi,
  clearToken,
  getMeApi,
  getToken,
  loginApi,
  registerApi,
} from '../lib/api'
import type { User } from '../lib/api'
import {
  createLocalBooking,
  createLocalVisit,
  getLocalBookings,
  getLocalSessionUser,
  getLocalVisits,
  localChangePassword,
  localLogin,
  localLogout,
  localRegister,
  updateLocalVisit,
} from '../lib/localStore'
import { getLocalLots } from '../lib/localStore'
import type { Booking, Lot, SiteVisit } from '../lib/api'
import { getLots, getMyBookingsApi, getMySiteVisitsApi } from '../lib/api'
import { createBookingApi, createSiteVisitApi, updateSiteVisitApi } from '../lib/api'
import { showToast } from '../lib/toast'

export type ApiMode = 'api' | 'local'

interface AuthContextValue {
  user: User | null
  loading: boolean
  /** 'api' khi backend trả lời, 'local' khi đang dùng dữ liệu local. */
  mode: ApiMode
  login: (identifier: string, password: string) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => void
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
  getLotsData: () => Promise<Lot[]>
  getMyVisits: () => Promise<SiteVisit[]>
  createVisit: (input: {
    need?: string
    need_other?: string | null
    lot?: string
    date?: string | null
    time?: string | null
    msg?: string | null
  }) => Promise<SiteVisit>
  updateVisit: (id: number, patch: { date?: string | null; time?: string | null; status?: 'cancelled' }) => Promise<SiteVisit | null>
  getMyBookings: () => Promise<Booking[]>
  createBooking: (lotCode: string, note?: string | null) => Promise<Booking>
}

export interface RegisterInput {
  name: string
  phone: string
  email: string
  password: string
  confirm_password: string
  terms_accepted: boolean
  address?: string | null
  dob?: string | null
  need?: string | null
  lot?: string | null
}

const AuthContext = createContext<AuthContextValue | null>(null)

function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState<ApiMode>('local')

  // Khôi phục phiên: thử token API trước, không được thì session local.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const token = getToken()
      if (token) {
        try {
          const me = await getMeApi()
          if (!cancelled) {
            setUser(me)
            setMode('api')
            setLoading(false)
          }
          return
        } catch {
          clearToken()
        }
      }
      const local = getLocalSessionUser()
      if (!cancelled) setUser(local)
      setLoading(false)
    })()
    // Loading chỉ tắt trong nhánh local; nhánh API return sớm sau setUser
    // nên tắt ở đây luôn để không treo màn hình khi API chậm (timeout 10s).
    const timer = window.setTimeout(() => {
      if (!cancelled) setLoading(false)
    }, 10_500)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('ebv-auth-changed'))
  }, [user])

  const login = useCallback(async (identifier: string, password: string) => {
    try {
      const { user: u } = await loginApi(identifier, password)
      setUser(u)
      setMode('api')
      showToast('Đăng nhập thành công!')
      return
    } catch (err) {
      // API lỗi mạng / chưa chạy (status 0) -> fallback local.
      // Sai mật khẩu (401/403) thì KHÔNG fallback, báo lỗi thật của server.
      if (isApiError(err) && err.status !== 0) throw err
    }
    const u = await localLogin(identifier, password)
    if (!u) throw new Error('Sai tên đăng nhập hoặc mật khẩu. Vui lòng thử lại.')
    setUser(u)
    setMode('local')
    showToast('Đăng nhập thành công! (đang dùng dữ liệu lưu trên máy — backend chưa chạy)')
  }, [])

  const register = useCallback(async (input: RegisterInput) => {
    try {
      const data = await registerApi(input)
      setUser(data.user)
      setMode('api')
      showToast('Tạo tài khoản thành công!')
      return
    } catch (err) {
      if (isApiError(err) && err.status !== 0) throw err
    }
    const u = await localRegister(input)
    setUser(u)
    setMode('local')
    showToast('Tạo tài khoản thành công! (đang dùng dữ liệu lưu trên máy — backend chưa chạy)')
  }, [])

  const logout = useCallback(() => {
    clearToken()
    localLogout()
    setUser(null)
    showToast('Đã đăng xuất.')
  }, [])

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!user) throw new Error('Vui lòng đăng nhập lại.')
      if (mode === 'api') {
        try {
          await changePasswordApi(currentPassword, newPassword)
          showToast('Đã đổi mật khẩu thành công.')
          return
        } catch (err) {
          if (isApiError(err) && err.status !== 0) throw err
        }
      }
      await localChangePassword(user, currentPassword, newPassword)
      showToast('Đã đổi mật khẩu thành công.')
    },
    [mode, user],
  )

  const getLotsData = useCallback(async (): Promise<Lot[]> => {
    try {
      const lots = await getLots()
      setMode('api')
      return lots
    } catch {
      return getLocalLots()
    }
  }, [])

  const getMyVisits = useCallback(async (): Promise<SiteVisit[]> => {
    if (!user) return []
    if (mode === 'api') {
      try {
        return await getMySiteVisitsApi()
      } catch {
        // Rơi xuống local.
      }
    }
    return getLocalVisits(user.id)
  }, [mode, user])

  const createVisit = useCallback(
    async (input: {
      need?: string
      need_other?: string | null
      lot?: string
      date?: string | null
      time?: string | null
      msg?: string | null
    }): Promise<SiteVisit> => {
      if (!user) throw new Error('Vui lòng đăng nhập để đặt lịch.')
      if (mode === 'api') {
        try {
          return await createSiteVisitApi(input)
        } catch (err) {
          if (isApiError(err) && err.status !== 0) throw err
        }
      }
      return createLocalVisit(user, input)
    },
    [mode, user],
  )

  const updateVisit = useCallback(
    async (
      id: number,
      patch: { date?: string | null; time?: string | null; status?: 'cancelled' },
    ): Promise<SiteVisit | null> => {
      if (!user) return null
      if (mode === 'api') {
        try {
          return await updateSiteVisitApi(id, patch)
        } catch {
          // Rơi xuống local.
        }
      }
      return updateLocalVisit(id, patch)
    },
    [mode, user],
  )

  const getMyBookings = useCallback(async (): Promise<Booking[]> => {
    if (!user) return []
    if (mode === 'api') {
      try {
        return await getMyBookingsApi()
      } catch {
        // Rơi xuống local.
      }
    }
    return getLocalBookings(user.id)
  }, [mode, user])

  const createBooking = useCallback(
    async (lotCode: string, note?: string | null): Promise<Booking> => {
      if (!user) throw new Error('Vui lòng đăng nhập để giữ chỗ.')
      if (mode === 'api') {
        try {
          return await createBookingApi({ lot_code: lotCode, note })
        } catch (err) {
          if (isApiError(err) && err.status !== 0) throw err
        }
      }
      const lots = getLocalLots()
      const lot = lots.find((l) => l.code === lotCode)
      return createLocalBooking(user, { lot_code: lotCode, note }, lot ? lot.id : null)
    },
    [mode, user],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      mode,
      login,
      register,
      logout,
      changePassword,
      getLotsData,
      getMyVisits,
      createVisit,
      updateVisit,
      getMyBookings,
      createBooking,
    }),
    [
      user,
      loading,
      mode,
      login,
      register,
      logout,
      changePassword,
      getLotsData,
      getMyVisits,
      createVisit,
      updateVisit,
      getMyBookings,
      createBooking,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth phải dùng trong <AuthProvider>.')
  return ctx
}
