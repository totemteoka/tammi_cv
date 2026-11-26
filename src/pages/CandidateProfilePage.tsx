import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ArrowLeft, Save } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import {
  ApiError,
  candidatesApi,
  employersApi,
  type CandidateProfile,
  type CandidateProfileInput,
  type EmployerProfile,
} from '../lib/api'
import { useAuth } from '../lib/auth'
import type { AuthMode } from '../components/AuthModal'

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

const INDUSTRY_SUGGESTIONS = [
  'Công nghệ thông tin',
  'Marketing / Truyền thông',
  'Kế toán / Kiểm toán',
  'Nhân sự',
  'Kinh doanh / Bán hàng',
  'Thiết kế / UI-UX',
  'Sản xuất',
  'Giáo dục',
  'Y tế',
  'Logistics',
]

const CITY_SUGGESTIONS = ['Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Hải Phòng', 'Cần Thơ', 'Bình Dương']

function splitCsv(value: string) {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

/** Format number as VN currency display: 15000000 → 15.000.000 */
function formatVndInput(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return ''
  return Math.trunc(value).toLocaleString('vi-VN')
}

/** Parse "15.000.000" / "15000000" → number */
function parseVndInput(value: string): number | null {
  const digits = value.replace(/[^\d]/g, '')
  if (!digits) return null
  const n = Number(digits)
  return Number.isNaN(n) ? null : n
}

function onVndChange(raw: string, setter: (v: string) => void) {
  const parsed = parseVndInput(raw)
  setter(parsed == null ? '' : formatVndInput(parsed))
}

export default function CandidateProfilePage({ onOpenAuth }: Props) {
  const { user, loading: authLoading, refreshMe, logout } = useAuth()
  const [restoring, setRestoring] = useState(false)

  const [profile, setProfile] = useState<CandidateProfile | null>(null)
  const [displayName, setDisplayName] = useState('')
  const [headline, setHeadline] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [gender, setGender] = useState('')
  const [email, setEmail] = useState('')
  const [currentCity, setCurrentCity] = useState('')
  const [locations, setLocations] = useState('')
  const [industries, setIndustries] = useState('')
  const [salaryMin, setSalaryMin] = useState('')
  const [salaryMax, setSalaryMax] = useState('')
  const [experienceYears, setExperienceYears] = useState('')

  const [employer, setEmployer] = useState<EmployerProfile | null>(null)
  const [legalName, setLegalName] = useState('')
  const [brandName, setBrandName] = useState('')
  const [description, setDescription] = useState('')
  const [representative, setRepresentative] = useState('')
  const [taxCode, setTaxCode] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedMsg, setSavedMsg] = useState('')

  const applyCandidate = (data: CandidateProfile) => {
    setProfile(data)
    setDisplayName(data.displayName ?? '')
    setHeadline(data.headline ?? '')
    setDateOfBirth(data.dateOfBirth ?? '')
    setGender(data.gender ?? '')
    setEmail(data.email ?? '')
    setCurrentCity(data.currentCity ?? '')
    setLocations(data.preferredLocations.join(', '))
    setIndustries(data.preferredIndustries.join(', '))
    setSalaryMin(formatVndInput(data.expectedSalaryMin))
    setSalaryMax(formatVndInput(data.expectedSalaryMax))
    setExperienceYears(data.experienceYears != null ? String(data.experienceYears) : '')
  }

  const applyEmployer = (data: EmployerProfile) => {
    setEmployer(data)
    setLegalName(data.legalName ?? '')
    setBrandName(data.brandName ?? '')
    setDescription(data.description ?? '')
    setRepresentative(data.representative ?? '')
    setTaxCode(data.taxCode ?? '')
  }

  // Token còn mà user chưa kịp hydrate → khôi phục phiên, không ép login lại
  useEffect(() => {
    if (authLoading || user) return
    const token = localStorage.getItem('tj_token')
    if (!token) return
    setRestoring(true)
    refreshMe()
      .catch(() => undefined)
      .finally(() => setRestoring(false))
  }, [authLoading, user, refreshMe])

  useEffect(() => {
    document.title = 'Hồ sơ | Tammi Jobs'
    if (!user) {
      setLoading(false)
      return
    }
    if (user.accountType === 'CmsStaff') {
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')
    setSavedMsg('')

    if (user.accountType === 'Candidate') {
      candidatesApi
        .me()
        .then(applyCandidate)
        .catch((err) => {
          setError(err instanceof ApiError ? err.message : 'Không tải được hồ sơ ứng viên')
        })
        .finally(() => setLoading(false))
      return
    }

    if (user.accountType === 'Employer') {
      employersApi
        .me()
        .then(applyEmployer)
        .catch((err) => {
          setError(err instanceof ApiError ? err.message : 'Không tải được hồ sơ doanh nghiệp')
        })
        .finally(() => setLoading(false))
    }
  }, [user?.id, user?.accountType])

  const handleSaveCandidate = async (e: FormEvent) => {
    e.preventDefault()
    if (!displayName.trim()) {
      setError('Vui lòng nhập họ và tên')
      return
    }
    setSaving(true)
    setError('')
    setSavedMsg('')
    try {
      const min = parseVndInput(salaryMin)
      const max = parseVndInput(salaryMax)
      const years = experienceYears.trim() ? Number(experienceYears) : null
      if (salaryMin.trim() && min == null) throw new Error('Lương tối thiểu không hợp lệ')
      if (salaryMax.trim() && max == null) throw new Error('Lương tối đa không hợp lệ')
      if (years != null && Number.isNaN(years)) throw new Error('Số năm kinh nghiệm không hợp lệ')
      if (min != null && max != null && min > max) {
        throw new Error('Lương tối thiểu không được lớn hơn lương tối đa')
      }

      const payload: CandidateProfileInput = {
        displayName: displayName.trim(),
        headline: headline.trim() || null,
        dateOfBirth: dateOfBirth || null,
        gender: (gender as CandidateProfileInput['gender']) || null,
        currentCity: currentCity.trim() || null,
        email: email.trim() || null,
        preferredLocations: splitCsv(locations),
        preferredIndustries: splitCsv(industries),
        expectedSalaryMin: min,
        expectedSalaryMax: max,
        experienceYears: years,
      }
      const saved = await candidatesApi.save(payload)
      applyCandidate(saved)
      await refreshMe().catch(() => undefined)
      setSavedMsg('Đã cập nhật hồ sơ cá nhân')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không lưu được hồ sơ')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveEmployer = async (e: FormEvent) => {
    e.preventDefault()
    if (!legalName.trim()) {
      setError('Vui lòng nhập tên pháp lý công ty')
      return
    }
    setSaving(true)
    setError('')
    setSavedMsg('')
    try {
      const saved = await employersApi.update({
        legalName: legalName.trim(),
        brandName: brandName.trim() || null,
        description: description.trim() || null,
        representative: representative.trim() || null,
        taxCode: taxCode.trim() || null,
      })
      applyEmployer(saved)
      await refreshMe().catch(() => undefined)
      setSavedMsg('Đã cập nhật hồ sơ doanh nghiệp')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không lưu được hồ sơ doanh nghiệp')
    } finally {
      setSaving(false)
    }
  }

  if (authLoading || restoring) {
    return (
      <>
        <Header onOpenAuth={onOpenAuth} />
        <main className="profile-page">
          <div className="container">
            <p className="profile-page__hint">Đang tải phiên đăng nhập...</p>
          </div>
        </main>
      </>
    )
  }

  if (!user) {
    return (
      <>
        <Header onOpenAuth={onOpenAuth} />
        <main className="profile-page">
          <div className="container profile-page__box">
            <h1>Hồ sơ</h1>
            <p>Bạn chưa đăng nhập. Đăng nhập để cập nhật hồ sơ.</p>
            <button type="button" className="profile-save-btn" onClick={() => onOpenAuth('login')}>
              Đăng nhập
            </button>
          </div>
        </main>
        <Footer />
      </>
    )
  }

  if (user.accountType === 'CmsStaff') {
    return <Navigate to="/cms" replace />
  }

  return (
    <>
      <Header onOpenAuth={onOpenAuth} />
      <main className="profile-page">
        <div className="container">
          <Link to="/" className="profile-page__back">
            <ArrowLeft size={16} /> Về trang chủ
          </Link>

          {user.accountType === 'Employer' ? (
            <>
              <div className="profile-page__head">
                <div>
                  <h1>Hồ sơ doanh nghiệp</h1>
                  <p>
                    Đang đăng nhập: <strong>{user.phone}</strong> · Nhà tuyển dụng
                  </p>
                </div>
                {employer?.verificationStatus && (
                  <div className="profile-page__badge">{employer.verificationStatus}</div>
                )}
              </div>

              {loading ? (
                <p className="profile-page__hint">Đang tải hồ sơ...</p>
              ) : (
                <form className="profile-page__card" onSubmit={handleSaveEmployer}>
                  {error && <p className="profile-page__error">{error}</p>}
                  {savedMsg && <p className="profile-page__ok">{savedMsg}</p>}

                  <fieldset className="profile-fieldset">
                    <legend>Thông tin công ty</legend>
                    <div className="profile-grid">
                      <label className="profile-field profile-field--full">
                        Tên pháp lý *
                        <input
                          value={legalName}
                          onChange={(e) => setLegalName(e.target.value)}
                          required
                        />
                      </label>
                      <label className="profile-field">
                        Tên thương hiệu
                        <input value={brandName} onChange={(e) => setBrandName(e.target.value)} />
                      </label>
                      <label className="profile-field">
                        Người đại diện
                        <input
                          value={representative}
                          onChange={(e) => setRepresentative(e.target.value)}
                        />
                      </label>
                      <label className="profile-field">
                        Mã số thuế
                        <input value={taxCode} onChange={(e) => setTaxCode(e.target.value)} />
                      </label>
                      <label className="profile-field">
                        Số điện thoại tài khoản
                        <input value={user.phone} disabled />
                      </label>
                      <label className="profile-field profile-field--full">
                        Mô tả công ty
                        <textarea
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          rows={4}
                          style={{
                            border: '1px solid var(--border)',
                            borderRadius: 8,
                            padding: '10px 12px',
                            font: 'inherit',
                          }}
                        />
                      </label>
                    </div>
                  </fieldset>

                  <div className="profile-page__actions">
                    <button type="submit" className="profile-save-btn" disabled={saving}>
                      <Save size={16} />
                      {saving ? 'Đang lưu...' : 'Lưu hồ sơ'}
                    </button>
                    <Link to="/tuyendung/dang-tin" className="profile-save-btn" style={{ background: '#10233a' }}>
                      Đăng tin tuyển dụng
                    </Link>
                  </div>
                </form>
              )}
            </>
          ) : (
            <>
              <div className="profile-page__head">
                <div>
                  <h1>Hồ sơ cá nhân</h1>
                  <p>
                    Đang đăng nhập: <strong>{user.phone}</strong> · Ứng viên
                  </p>
                </div>
                {profile?.age != null && (
                  <div className="profile-page__badge">{profile.age} tuổi</div>
                )}
              </div>

              {loading ? (
                <p className="profile-page__hint">Đang tải hồ sơ...</p>
              ) : (
                <form className="profile-page__card" onSubmit={handleSaveCandidate}>
                  {error && <p className="profile-page__error">{error}</p>}
                  {savedMsg && <p className="profile-page__ok">{savedMsg}</p>}

                  <fieldset className="profile-fieldset">
                    <legend>Thông tin cơ bản</legend>
                    <div className="profile-grid">
                      <label className="profile-field">
                        Họ và tên *
                        <input
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="Nguyễn Văn A"
                          required
                        />
                      </label>
                      <label className="profile-field">
                        Số điện thoại
                        <input value={profile?.phone ?? user.phone} disabled />
                      </label>
                      <label className="profile-field">
                        Email
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="ban@email.com"
                        />
                      </label>
                      <label className="profile-field">
                        Ngày sinh
                        <input
                          type="date"
                          value={dateOfBirth}
                          onChange={(e) => setDateOfBirth(e.target.value)}
                        />
                      </label>
                      <label className="profile-field">
                        Giới tính
                        <select value={gender} onChange={(e) => setGender(e.target.value)}>
                          <option value="">— Chọn —</option>
                          <option value="Nam">Nam</option>
                          <option value="Nữ">Nữ</option>
                          <option value="Khác">Khác</option>
                        </select>
                      </label>
                      <label className="profile-field">
                        Thành phố hiện tại
                        <input
                          list="city-suggestions"
                          value={currentCity}
                          onChange={(e) => setCurrentCity(e.target.value)}
                          placeholder="Hà Nội"
                        />
                        <datalist id="city-suggestions">
                          {CITY_SUGGESTIONS.map((c) => (
                            <option key={c} value={c} />
                          ))}
                        </datalist>
                      </label>
                    </div>
                  </fieldset>

                  <fieldset className="profile-fieldset">
                    <legend>Mục tiêu nghề nghiệp</legend>
                    <div className="profile-grid">
                      <label className="profile-field profile-field--full">
                        Headline / vị trí mong muốn
                        <input
                          value={headline}
                          onChange={(e) => setHeadline(e.target.value)}
                          placeholder="Frontend Developer · React"
                        />
                      </label>
                      <label className="profile-field profile-field--full">
                        Ngành nghề quan tâm
                        <input
                          list="industry-suggestions"
                          value={industries}
                          onChange={(e) => setIndustries(e.target.value)}
                          placeholder="Công nghệ thông tin, Marketing (cách nhau bằng dấu phẩy)"
                        />
                        <datalist id="industry-suggestions">
                          {INDUSTRY_SUGGESTIONS.map((c) => (
                            <option key={c} value={c} />
                          ))}
                        </datalist>
                      </label>
                      <label className="profile-field profile-field--full">
                        Địa điểm làm việc mong muốn
                        <input
                          value={locations}
                          onChange={(e) => setLocations(e.target.value)}
                          placeholder="Hà Nội, TP. Hồ Chí Minh"
                        />
                      </label>
                      <label className="profile-field">
                        Số năm kinh nghiệm
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          value={experienceYears}
                          onChange={(e) => setExperienceYears(e.target.value)}
                          placeholder="3"
                        />
                      </label>
                      <label className="profile-field">
                        Lương mong muốn min (VND)
                        <input
                          type="text"
                          inputMode="numeric"
                          value={salaryMin}
                          onChange={(e) => onVndChange(e.target.value, setSalaryMin)}
                          placeholder="15.000.000"
                        />
                      </label>
                      <label className="profile-field">
                        Lương mong muốn max (VND)
                        <input
                          type="text"
                          inputMode="numeric"
                          value={salaryMax}
                          onChange={(e) => onVndChange(e.target.value, setSalaryMax)}
                          placeholder="40.000.000"
                        />
                      </label>
                    </div>
                  </fieldset>

                  <div className="profile-page__actions">
                    <button type="submit" className="profile-save-btn" disabled={saving}>
                      <Save size={16} />
                      {saving ? 'Đang lưu...' : 'Lưu hồ sơ'}
                    </button>
                    {profile?.profileUpdatedAt && (
                      <span className="profile-page__hint">
                        Cập nhật lần cuối:{' '}
                        {new Date(profile.profileUpdatedAt).toLocaleString('vi-VN')}
                      </span>
                    )}
                  </div>
                </form>
              )}
            </>
          )}

          <p className="profile-page__hint" style={{ marginTop: 16 }}>
            Sai loại tài khoản?{' '}
            <button type="button" className="auth-link" onClick={logout}>
              Đăng xuất
            </button>{' '}
            rồi đăng nhập lại đúng SĐT.
          </p>
        </div>
      </main>
      <Footer />
    </>
  )
}
