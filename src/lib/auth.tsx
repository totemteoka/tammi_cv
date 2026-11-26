import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ApiError, authApi, setAuthToken, setEmployerId } from './api'

export type SessionUser = {
  id: string
  accountType: string
  phone: string
  email?: string | null
  displayName?: string | null
}

type AuthContextValue = {
  user: SessionUser | null
  loading: boolean
  setSession: (payload: {
    token: string
    account: { id: string; accountType: string; phone: string; email?: string | null }
    memberships?: Array<{ employerId: string }>
    displayName?: string | null
  }) => void
  logout: () => void
  refreshMe: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [loading, setLoading] = useState(true)

  const logout = useCallback(() => {
    setAuthToken(null)
    setEmployerId(null)
    setUser(null)
  }, [])

  const setSession: AuthContextValue['setSession'] = useCallback((payload) => {
    setAuthToken(payload.token)
    const employerId = payload.memberships?.[0]?.employerId
    if (employerId) {
      setEmployerId(employerId)
    } else if (payload.account.accountType !== 'Employer') {
      setEmployerId(null)
    }
    // Employer mà chưa có membership: giữ / không set — refreshMe sẽ bổ sung sau register-employer
    setUser({
      id: payload.account.id,
      accountType: payload.account.accountType,
      phone: payload.account.phone,
      email: payload.account.email,
      displayName: payload.displayName ?? null,
    })
  }, [])

  const refreshMe = useCallback(async () => {
    try {
      const me = (await authApi.me()) as {
        id: string
        accountType: string
        phone: string
        email?: string | null
        candidateProfile?: { displayName?: string | null } | null
        employerMemberships?: Array<{
          employerId: string
          employer?: { brandName?: string | null; legalName?: string }
        }>
      }
      if (me.accountType === 'Employer') {
        const employerId = me.employerMemberships?.[0]?.employerId
        setEmployerId(employerId ?? null)
      } else {
        setEmployerId(null)
      }
      const employerName =
        me.employerMemberships?.[0]?.employer?.brandName ??
        me.employerMemberships?.[0]?.employer?.legalName ??
        null
      setUser({
        id: me.id,
        accountType: me.accountType,
        phone: me.phone,
        email: me.email,
        displayName: me.candidateProfile?.displayName ?? employerName,
      })
    } catch (err) {
      // Chỉ xoá phiên khi token thật sự hết hạn / không hợp lệ
      if (err instanceof ApiError && err.status === 401) {
        logout()
      }
      throw err
    }
  }, [logout])

  useEffect(() => {
    const token = localStorage.getItem('tj_token')
    if (!token) {
      setLoading(false)
      return
    }
    refreshMe()
      .catch(() => {
        /* giữ nguyên user hiện có nếu API lỗi tạm thời */
      })
      .finally(() => setLoading(false))
  }, [refreshMe])

  const value = useMemo(
    () => ({ user, loading, setSession, logout, refreshMe }),
    [user, loading, setSession, logout, refreshMe],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export function accountTypeLabel(accountType: string | null | undefined): string {
  switch (accountType) {
    case 'Candidate':
      return 'Ứng viên'
    case 'Employer':
      return 'Nhà tuyển dụng'
    case 'CmsStaff':
      return 'Quản trị CMS'
    default:
      return 'Tài khoản'
  }
}

/** Normalize VN phone to E.164 (+84...) */
export function normalizePhone(input: string): string {
  const digits = input.replace(/[^\d+]/g, '')
  if (digits.startsWith('+84')) return `+${digits.replace(/\D/g, '')}`
  if (digits.startsWith('84') && digits.length >= 10) return `+${digits.replace(/\D/g, '')}`
  if (digits.startsWith('0') && digits.length >= 9) return `+84${digits.slice(1)}`
  const onlyDigits = digits.replace(/\D/g, '')
  if (/^\d{9,10}$/.test(onlyDigits)) return `+84${onlyDigits}`
  return digits.startsWith('+') ? `+${onlyDigits}` : `+${onlyDigits}`
}
