import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ArrowLeft, Building2, Plus, Save } from 'lucide-react'
import { ApiError, authApi, jobsApi, setEmployerId } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { AuthMode } from '../components/AuthModal'
import '../employer.css'

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

type Gate = 'boot' | 'need-login' | 'need-company' | 'ready'

function formatVndInput(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return ''
  return Math.trunc(value).toLocaleString('vi-VN')
}

function parseVndInput(value: string): number | undefined {
  const digits = value.replace(/[^\d]/g, '')
  if (!digits) return undefined
  const n = Number(digits)
  return Number.isNaN(n) ? undefined : n
}

function onVndChange(raw: string, setter: (v: string) => void) {
  const parsed = parseVndInput(raw)
  setter(parsed == null ? '' : formatVndInput(parsed))
}

async function resolveEmployerId(): Promise<string | null> {
  const me = (await authApi.me()) as {
    accountType: string
    employerMemberships?: Array<{ employerId: string }>
  }
  if (me.accountType !== 'Employer') return null
  const id = me.employerMemberships?.[0]?.employerId ?? null
  setEmployerId(id)
  return id
}

export default function EmployerJobCreatePage({ onOpenAuth }: Props) {
  const { user, loading: authLoading, logout, refreshMe } = useAuth()
  const [gate, setGate] = useState<Gate>('boot')
  const [companyId, setCompanyId] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [requirements, setRequirements] = useState('')
  const [benefits, setBenefits] = useState('')
  const [city, setCity] = useState('Hà Nội')
  const [category, setCategory] = useState('IT / Phần mềm')
  const [employmentType, setEmploymentType] = useState('FullTime')
  const [experienceLevel, setExperienceLevel] = useState('1-3 năm')
  const [salaryMin, setSalaryMin] = useState('')
  const [salaryMax, setSalaryMax] = useState('')
  const [submitForReview, setSubmitForReview] = useState(true)
  const [expireDays, setExpireDays] = useState(30)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [brandName, setBrandName] = useState('')
  const [taxCode, setTaxCode] = useState('')
  const [creatingCompany, setCreatingCompany] = useState(false)
  const [myJobs, setMyJobs] = useState<
    Array<{
      id: string
      postingStatus: string
      revisions: Array<{ title: string }>
      currentPublishedRevision: { title: string } | null
    }>
  >([])

  const loadMine = async () => {
    const rows = await jobsApi.mine()
    setMyJobs(rows)
  }

  const checkCompanyGate = async () => {
    setError('')
    if (!user) {
      setGate('need-login')
      setCompanyId(null)
      return
    }
    if (user.accountType !== 'Employer') {
      setGate('need-login')
      setCompanyId(null)
      return
    }
    setGate('boot')
    try {
      await refreshMe().catch(() => undefined)
      const id = await resolveEmployerId()
      if (!id) {
        setCompanyId(null)
        setGate('need-company')
        return
      }
      setCompanyId(id)
      setGate('ready')
      await loadMine().catch(() => undefined)
    } catch (err) {
      setCompanyId(null)
      setGate('need-company')
      setError(err instanceof ApiError ? err.message : 'Không kiểm tra được doanh nghiệp')
    }
  }

  useEffect(() => {
    document.title = 'Đăng tin tuyển dụng | Tammi Jobs'
    if (authLoading) return
    void checkCompanyGate()
  }, [authLoading, user?.id, user?.accountType])

  const handleCreateCompany = async (e: FormEvent) => {
    e.preventDefault()
    if (!companyName.trim()) {
      setError('Vui lòng nhập tên công ty')
      return
    }
    setCreatingCompany(true)
    setError('')
    setSuccess('')
    try {
      const company = await authApi.registerEmployer({
        legalName: companyName.trim(),
        brandName: brandName.trim() || companyName.trim(),
        taxCode: taxCode.trim() || undefined,
      })
      setEmployerId(company.id)
      setCompanyId(company.id)
      await refreshMe().catch(() => undefined)
      setSuccess('Đã tạo doanh nghiệp. Tiếp tục đăng tin bên dưới.')
      setGate('ready')
      await loadMine().catch(() => undefined)
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : 'Không tạo được công ty')
    } finally {
      setCreatingCompany(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (gate !== 'ready' || !companyId) {
      setError('Chưa có ID doanh nghiệp — hãy tạo công ty trước.')
      setGate('need-company')
      return
    }
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      setEmployerId(companyId)
      const min = parseVndInput(salaryMin)
      const max = parseVndInput(salaryMax)
      if (min != null && max != null && min > max) {
        throw new Error('Lương tối thiểu không được lớn hơn lương tối đa')
      }
      const job = await jobsApi.create({
        title: title.trim(),
        description: description.trim(),
        requirements: requirements.trim() || undefined,
        benefits: benefits.trim() || undefined,
        city: city.trim() || undefined,
        category: category.trim() || undefined,
        employmentType,
        experienceLevel: experienceLevel.trim() || undefined,
        salaryMin: min,
        salaryMax: max,
        submitForReview,
        expireDays,
      })
      setSuccess(
        job.postingStatus === 'Published'
          ? `Đã đăng tin thành công · hạn ${expireDays} ngày.`
          : job.postingStatus === 'PendingReview'
            ? `Đã gửi tin — chờ CMS duyệt · hạn dự kiến ${expireDays} ngày.`
            : `Đã tạo tin ở trạng thái ${job.postingStatus}.`,
      )
      setTitle('')
      setDescription('')
      setRequirements('')
      setBenefits('')
      setSalaryMin('')
      setSalaryMax('')
      await loadMine()
    } catch (err) {
      const message = err instanceof ApiError || err instanceof Error ? err.message : 'Không tạo được tin'
      setError(message)
      if (message.includes('doanh nghiệp') || message.includes('X-Employer-Id') || message.includes('tenant')) {
        setGate('need-company')
        setCompanyId(null)
        setEmployerId(null)
      }
    } finally {
      setSaving(false)
    }
  }

  if (authLoading || gate === 'boot') {
    return (
      <div className="epl">
        <main className="container" style={{ padding: '48px 16px' }}>
          Đang kiểm tra tài khoản / doanh nghiệp...
        </main>
      </div>
    )
  }

  if (user && user.accountType === 'CmsStaff') {
    return <Navigate to="/cms" replace />
  }

  return (
    <div className="epl">
      <header className="epl-header">
        <div className="epl-header__inner">
          <Link to="/tuyendung" className="logo">
            <div className="logo__text">
              top<span>cv</span>
            </div>
          </Link>
          <div className="epl-header__actions">
            <Link to="/tuyendung" className="epl-btn epl-btn--ghost">
              <ArrowLeft size={16} /> Về trang NTD
            </Link>
            {user?.accountType === 'Employer' ? (
              <Link to="/ho-so" className="epl-btn epl-btn--ghost">
                {user.displayName || user.phone}
              </Link>
            ) : (
              <button type="button" className="epl-btn epl-btn--primary" onClick={() => onOpenAuth('login')}>
                Đăng nhập NTD
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="container" style={{ padding: '28px 16px 64px', maxWidth: 920 }}>
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ margin: '0 0 6px', fontSize: 28 }}>Đăng tin tuyển dụng</h1>
          <p style={{ margin: 0, color: '#5b6b7c' }}>
            {gate === 'need-company'
              ? 'Bắt buộc tạo doanh nghiệp trước khi đăng tin.'
              : gate === 'ready'
                ? `Doanh nghiệp đã sẵn sàng (ID: ${companyId?.slice(0, 8)}…)`
                : 'Cần đăng nhập Nhà tuyển dụng.'}
          </p>
        </div>

        {/* Step indicator */}
        {user?.accountType === 'Employer' && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
            <span
              style={{
                ...stepStyle,
                background: gate === 'need-company' ? '#00B14F' : '#e5f7ed',
                color: gate === 'need-company' ? '#fff' : '#009643',
              }}
            >
              1. Doanh nghiệp
            </span>
            <span
              style={{
                ...stepStyle,
                background: gate === 'ready' ? '#00B14F' : '#f0f0f0',
                color: gate === 'ready' ? '#fff' : '#6f7882',
              }}
            >
              2. Đăng tin
            </span>
          </div>
        )}

        {gate === 'need-login' && (
          <div style={cardStyle}>
            <p style={{ marginBottom: 12 }}>
              {user?.accountType === 'Candidate'
                ? 'Bạn đang đăng nhập Ứng viên. Đăng tin cần tài khoản Nhà tuyển dụng (SĐT khác).'
                : 'Bạn cần đăng nhập tài khoản Nhà tuyển dụng để đăng tin.'}
            </p>
            {user?.accountType === 'Candidate' && (
              <button type="button" className="epl-btn epl-btn--ghost" onClick={logout} style={{ marginRight: 8 }}>
                Đăng xuất
              </button>
            )}
            <button type="button" className="epl-btn epl-btn--primary" onClick={() => onOpenAuth('login')}>
              Đăng nhập Nhà tuyển dụng
            </button>
            <p style={{ marginTop: 10, fontSize: 13, color: '#6f7882' }}>
              Demo NTD: <code>+84902223344</code> / OTP <code>123456</code>
            </p>
          </div>
        )}

        {gate === 'need-company' && (
          <form onSubmit={handleCreateCompany} style={{ ...cardStyle, display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Building2 size={20} color="#00B14F" />
              <h2 style={{ margin: 0, fontSize: 18 }}>Tạo doanh nghiệp trước</h2>
            </div>
            <p style={{ margin: 0, color: '#6f7882', fontSize: 14 }}>
              Chưa có ID doanh nghiệp gắn với tài khoản. Hoàn tất bước này rồi mới được đăng tin.
            </p>
            {error && <p style={{ color: '#c0392b', margin: 0 }}>{error}</p>}
            <label style={labelStyle}>
              Tên pháp lý công ty *
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
                placeholder="Công ty TNHH ABC"
                style={inputStyle}
              />
            </label>
            <label style={labelStyle}>
              Tên thương hiệu
              <input
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="ABC Tech"
                style={inputStyle}
              />
            </label>
            <label style={labelStyle}>
              Mã số thuế
              <input
                value={taxCode}
                onChange={(e) => setTaxCode(e.target.value)}
                placeholder="0123456789"
                style={inputStyle}
              />
            </label>
            <button
              type="submit"
              className="epl-btn epl-btn--primary"
              disabled={creatingCompany}
              style={{ width: 'fit-content' }}
            >
              {creatingCompany ? 'Đang tạo...' : 'Tạo doanh nghiệp & tiếp tục'}
            </button>
          </form>
        )}

        {gate === 'ready' && (
          <>
            <form onSubmit={handleSubmit} style={{ ...cardStyle, display: 'grid', gap: 14 }}>
              {error && <p style={{ color: '#c0392b', margin: 0 }}>{error}</p>}
              {success && <p style={{ color: '#0f6e56', margin: 0 }}>{success}</p>}

              <label style={labelStyle}>
                Tiêu đề tin *
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  minLength={3}
                  placeholder="Frontend Developer (React)"
                  style={inputStyle}
                />
              </label>

              <label style={labelStyle}>
                Mô tả công việc *
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  minLength={10}
                  rows={5}
                  placeholder="Mô tả trách nhiệm, môi trường làm việc..."
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <label style={labelStyle}>
                  Yêu cầu
                  <textarea
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    rows={3}
                    style={{ ...inputStyle, resize: 'vertical' }}
                  />
                </label>
                <label style={labelStyle}>
                  Quyền lợi
                  <textarea
                    value={benefits}
                    onChange={(e) => setBenefits(e.target.value)}
                    rows={3}
                    style={{ ...inputStyle, resize: 'vertical' }}
                  />
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <label style={labelStyle}>
                  Thành phố
                  <input value={city} onChange={(e) => setCity(e.target.value)} style={inputStyle} />
                </label>
                <label style={labelStyle}>
                  Ngành
                  <input value={category} onChange={(e) => setCategory(e.target.value)} style={inputStyle} />
                </label>
                <label style={labelStyle}>
                  Kinh nghiệm
                  <input
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    style={inputStyle}
                  />
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <label style={labelStyle}>
                  Hình thức
                  <select
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value)}
                    style={inputStyle}
                  >
                    <option value="FullTime">Toàn thời gian</option>
                    <option value="PartTime">Bán thời gian</option>
                    <option value="Contract">Hợp đồng</option>
                    <option value="Internship">Thực tập</option>
                  </select>
                </label>
                <label style={labelStyle}>
                  Lương min (VND)
                  <input
                    value={salaryMin}
                    onChange={(e) => onVndChange(e.target.value, setSalaryMin)}
                    placeholder="15.000.000"
                    inputMode="numeric"
                    style={inputStyle}
                  />
                </label>
                <label style={labelStyle}>
                  Lương max (VND)
                  <input
                    value={salaryMax}
                    onChange={(e) => onVndChange(e.target.value, setSalaryMax)}
                    placeholder="25.000.000"
                    inputMode="numeric"
                    style={inputStyle}
                  />
                </label>
              </div>

              <label style={labelStyle}>
                Thời hạn đăng tin
                <select
                  value={expireDays}
                  onChange={(e) => setExpireDays(Number(e.target.value))}
                  style={inputStyle}
                >
                  <option value={7}>7 ngày</option>
                  <option value={15}>15 ngày</option>
                  <option value={30}>30 ngày</option>
                  <option value={45}>45 ngày</option>
                  <option value={60}>60 ngày</option>
                  <option value={90}>90 ngày</option>
                </select>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                <input
                  type="checkbox"
                  checked={submitForReview}
                  onChange={(e) => setSubmitForReview(e.target.checked)}
                />
                Gửi duyệt / đăng ngay (bỏ chọn = lưu Draft)
              </label>

              <button
                type="submit"
                className="epl-btn epl-btn--primary"
                disabled={saving}
                style={{ width: 'fit-content' }}
              >
                {saving ? (
                  'Đang tạo...'
                ) : (
                  <>
                    <Plus size={16} /> Tạo tin tuyển dụng
                  </>
                )}
              </button>
            </form>

            <section style={{ marginTop: 28 }}>
              <h2 style={{ fontSize: 18, marginBottom: 12 }}>Tin đã tạo</h2>
              {myJobs.length === 0 ? (
                <p style={{ color: '#6f7882' }}>Chưa có tin nào.</p>
              ) : (
                <ul style={{ listStyle: 'none', display: 'grid', gap: 10, padding: 0 }}>
                  {myJobs.map((job) => (
                    <li key={job.id} style={{ ...cardStyle, padding: '12px 14px' }}>
                      <strong>
                        {job.currentPublishedRevision?.title ??
                          job.revisions[0]?.title ??
                          'Tin tuyển dụng'}
                      </strong>
                      <div style={{ fontSize: 13, color: '#6f7882' }}>{job.postingStatus}</div>
                    </li>
                  ))}
                </ul>
              )}
              <button
                type="button"
                className="epl-btn epl-btn--ghost"
                onClick={() => void loadMine()}
                style={{ marginTop: 10 }}
              >
                <Save size={14} /> Làm mới danh sách
              </button>
            </section>
          </>
        )}
      </main>
    </div>
  )
}

const inputStyle: CSSProperties = {
  border: '1px solid #e9eaec',
  borderRadius: 8,
  padding: '10px 12px',
  font: 'inherit',
  fontWeight: 400,
}

const labelStyle: CSSProperties = {
  display: 'grid',
  gap: 6,
  fontWeight: 600,
  fontSize: 13,
}

const cardStyle: CSSProperties = {
  background: '#fff',
  border: '1px solid #e9eaec',
  borderRadius: 12,
  padding: 24,
}

const stepStyle: CSSProperties = {
  borderRadius: 999,
  padding: '6px 12px',
  fontSize: 13,
  fontWeight: 700,
}
