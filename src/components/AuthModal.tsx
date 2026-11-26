import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Phone, X } from 'lucide-react'
import { ApiError, authApi } from '../lib/api'
import { accountTypeLabel, normalizePhone, useAuth } from '../lib/auth'

export type AuthMode = 'login' | 'register'

type Props = {
  open: boolean
  mode: AuthMode
  onClose: () => void
  onSwitchMode: (mode: AuthMode) => void
  defaultAccountType?: 'Candidate' | 'Employer'
}

type Step = 'phone' | 'otp'

function Logo() {
  return (
    <div className="auth-logo">
      <svg viewBox="0 0 48 48" fill="none" width={36} height={36}>
        <rect width="48" height="48" rx="10" fill="#00B14F" />
        <path
          d="M12 14h10.5c4.2 0 7 2.5 7 6.2 0 2.6-1.4 4.6-3.7 5.5L32 34h-5.2l-5.4-7.4H17.2V34H12V14zm5.2 4.2v5.2h4.6c2.1 0 3.3-1 3.3-2.6s-1.2-2.6-3.3-2.6H17.2z"
          fill="#fff"
        />
      </svg>
      <span>
        top<span>cv</span>
      </span>
    </div>
  )
}

export default function AuthModal({
  open,
  mode,
  onClose,
  onSwitchMode,
  defaultAccountType = 'Candidate',
}: Props) {
  const { setSession, refreshMe } = useAuth()
  const [step, setStep] = useState<Step>('phone')
  const [accountType, setAccountType] = useState<'Candidate' | 'Employer'>(defaultAccountType)
  const [phone, setPhone] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [otp, setOtp] = useState('')
  const [devCode, setDevCode] = useState<string | null>(null)
  const [agree, setAgree] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const inFlight = useRef(false)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    setStep('phone')
    setAccountType(defaultAccountType)
    setPhone('')
    setDisplayName('')
    setOtp('')
    setDevCode(null)
    setAgree(false)
    setErrors({})
    setSuccess('')
    setSubmitting(false)
    inFlight.current = false

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, mode, defaultAccountType])

  if (!open) return null

  const title =
    mode === 'login'
      ? step === 'phone'
        ? 'Chào mừng quay trở lại'
        : 'Nhập mã OTP'
      : step === 'phone'
        ? 'Đăng ký tài khoản'
        : 'Xác thực số điện thoại'

  const requestOtp = async (e: FormEvent) => {
    e.preventDefault()
    if (inFlight.current) return
    const next: Record<string, string> = {}
    const normalized = normalizePhone(phone)
    if (!phone.trim()) next.phone = 'Vui lòng nhập số điện thoại'
    else if (!/^\+84\d{9,10}$/.test(normalized)) next.phone = 'Số điện thoại không hợp lệ'
    if (mode === 'register') {
      if (!displayName.trim()) next.displayName = 'Vui lòng nhập họ tên'
      if (!agree) next.agree = 'Bạn cần đồng ý điều khoản'
    }
    setErrors(next)
    if (Object.keys(next).length) return

    inFlight.current = true
    setSubmitting(true)
    setErrors({})
    setSuccess('')
    try {
      const data = await authApi.requestOtp(normalized, accountType)
      setPhone(data.phone || normalized)
      setDevCode(data.devCode ?? null)
      setOtp(data.devCode ?? '')
      // Login: auto-align toggle với loại đã đăng ký (tránh W2-01)
      if (
        data.existingAccountType === 'Candidate' ||
        data.existingAccountType === 'Employer'
      ) {
        setAccountType(data.existingAccountType)
      }
      setStep('otp')
      const typeHint = data.existingAccountType
        ? ` (SĐT này là tài khoản ${accountTypeLabel(data.existingAccountType)})`
        : ''
      setSuccess(
        data.devCode
          ? `Đã gửi OTP (dev: ${data.devCode}) — còn ${data.expiresInSec / 60} phút${typeHint}`
          : `Đã gửi mã OTP tới số điện thoại của bạn${typeHint}`,
      )
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Không gửi được OTP'
      setErrors({ form: message })
    } finally {
      inFlight.current = false
      setSubmitting(false)
    }
  }

  const verifyOtp = async (e: FormEvent) => {
    e.preventDefault()
    if (inFlight.current) return
    const next: Record<string, string> = {}
    if (!otp.trim()) next.otp = 'Vui lòng nhập mã OTP'
    else if (!/^\d{4,8}$/.test(otp.trim())) next.otp = 'Mã OTP không hợp lệ'
    setErrors(next)
    if (Object.keys(next).length) return

    inFlight.current = true
    setSubmitting(true)
    setErrors({})
    try {
      const data = await authApi.verifyOtp({
        phone: normalizePhone(phone),
        code: otp.trim(),
        accountType,
        displayName: mode === 'register' ? displayName.trim() : undefined,
        intent: mode === 'register' ? 'register' : 'login',
      })
      setSession({
        token: data.token,
        account: data.account,
        memberships: data.memberships,
        displayName: mode === 'register' ? displayName.trim() : null,
      })
      // Đồng bộ lại membership / X-Employer-Id từ /me
      await refreshMe().catch(() => undefined)
      setSuccess(
        mode === 'login'
          ? `Đăng nhập thành công (${accountTypeLabel(data.account.accountType)})`
          : `Tạo tài khoản thành công (${data.account.phone})`,
      )
      window.setTimeout(() => onCloseRef.current(), 900)
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Xác thực OTP thất bại'
      setErrors({ form: message })
    } finally {
      inFlight.current = false
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-overlay" role="presentation" onClick={onClose}>
      <div
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="auth-modal__close" onClick={onClose} aria-label="Đóng">
          <X size={20} />
        </button>

        <Logo />

        <h2 id="auth-title" className="auth-modal__title">
          {title}
        </h2>
        <p className="auth-modal__subtitle">
          {step === 'phone'
            ? 'Đăng nhập bằng số điện thoại + OTP (một SĐT chỉ thuộc một loại: Ứng viên hoặc Nhà tuyển dụng).'
            : `Nhập mã OTP đã gửi tới ${phone}`}
        </p>

        {step === 'phone' ? (
          <form className="auth-form" onSubmit={requestOtp} noValidate>
            <div className="auth-field">
              <span>Loại tài khoản</span>
              <div className="auth-account-type">
                <button
                  type="button"
                  className={`auth-type-btn${accountType === 'Candidate' ? ' active' : ''}`}
                  onClick={() => setAccountType('Candidate')}
                >
                  Ứng viên
                </button>
                <button
                  type="button"
                  className={`auth-type-btn${accountType === 'Employer' ? ' active' : ''}`}
                  onClick={() => setAccountType('Employer')}
                >
                  Nhà tuyển dụng
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <label className="auth-field">
                <span>Họ và tên</span>
                <input
                  type="text"
                  placeholder="Nhập họ tên"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  autoComplete="name"
                />
                {errors.displayName && <em className="auth-error">{errors.displayName}</em>}
              </label>
            )}

            <label className="auth-field">
              <span>Số điện thoại</span>
              <div className="auth-input-wrap">
                <input
                  type="tel"
                  placeholder="0901234567 hoặc +84901234567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                />
                <span className="auth-eye" aria-hidden>
                  <Phone size={18} />
                </span>
              </div>
              {errors.phone && <em className="auth-error">{errors.phone}</em>}
            </label>

            {mode === 'register' && (
              <>
                <label className="auth-check">
                  <input
                    type="checkbox"
                    checked={agree}
                    onChange={(e) => setAgree(e.target.checked)}
                  />
                  <span>
                    Tôi đã đọc và đồng ý với{' '}
                    <a href="#dieu-khoan">Điều khoản dịch vụ</a> và{' '}
                    <a href="#bao-mat">Chính sách quyền riêng tư</a>
                  </span>
                </label>
                {errors.agree && <em className="auth-error">{errors.agree}</em>}
              </>
            )}

            {errors.form && <em className="auth-error">{errors.form}</em>}

            <button type="submit" className="auth-submit" disabled={submitting}>
              {submitting ? 'Đang gửi OTP...' : 'Tiếp tục'}
              {!submitting && <ArrowRight size={18} />}
            </button>
          </form>
        ) : (
          <form className="auth-form" onSubmit={verifyOtp} noValidate>
            <p className="auth-field" style={{ marginBottom: 0 }}>
              <span>
                Loại tài khoản: <strong>{accountTypeLabel(accountType)}</strong>
              </span>
            </p>
            <label className="auth-field">
              <span>Mã OTP</span>
              <input
                type="text"
                inputMode="numeric"
                placeholder="Nhập 6 số"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                autoComplete="one-time-code"
              />
              {devCode && (
                <small className="auth-dev-hint">Dev OTP: {devCode} (chỉ hiện ở môi trường dev)</small>
              )}
              {errors.otp && <em className="auth-error">{errors.otp}</em>}
            </label>

            {errors.form && <em className="auth-error">{errors.form}</em>}

            <button type="submit" className="auth-submit" disabled={submitting}>
              {submitting
                ? 'Đang xác thực...'
                : mode === 'login'
                  ? 'Đăng nhập'
                  : 'Hoàn tất đăng ký'}
              {!submitting && <ArrowRight size={18} />}
            </button>

            <p className="auth-switch">
              <button
                type="button"
                className="auth-link"
                onClick={() => {
                  setStep('phone')
                  setOtp('')
                  setDevCode(null)
                  setErrors({})
                }}
              >
                ← Đổi số điện thoại
              </button>
              {' · '}
              <button
                type="button"
                className="auth-link"
                disabled={submitting}
                onClick={async () => {
                  if (inFlight.current) return
                  inFlight.current = true
                  setSubmitting(true)
                  setErrors({})
                  try {
                    const data = (await authApi.requestOtp(normalizePhone(phone), accountType)) as {
                      phone?: string
                      expiresInSec?: number
                      devCode?: string
                    }
                    if (data.phone) setPhone(data.phone)
                    setDevCode(data.devCode ?? null)
                    if (data.devCode) setOtp(data.devCode)
                    setSuccess(
                      data.devCode
                        ? `Đã gửi lại OTP (dev: ${data.devCode})`
                        : 'Đã gửi lại OTP',
                    )
                  } catch (err) {
                    const message = err instanceof ApiError ? err.message : 'Không gửi lại được OTP'
                    setErrors({ form: message })
                  } finally {
                    inFlight.current = false
                    setSubmitting(false)
                  }
                }}
              >
                Gửi lại OTP
              </button>
            </p>
          </form>
        )}

        <p className="auth-switch">
          {mode === 'login' ? (
            <>
              Bạn chưa có tài khoản?{' '}
              <button type="button" className="auth-link" onClick={() => onSwitchMode('register')}>
                Đăng ký ngay
              </button>
            </>
          ) : (
            <>
              Bạn đã có tài khoản?{' '}
              <button type="button" className="auth-link" onClick={() => onSwitchMode('login')}>
                Đăng nhập ngay
              </button>
            </>
          )}
        </p>

        {success && <div className="auth-toast">{success}</div>}

        <div className="auth-help">
          Demo: Ứng viên <code>+84901112233</code> · Nhà tuyển dụng <code>+84902223344</code> · OTP{' '}
          <code>123456</code>
        </div>
      </div>
    </div>
  )
}
