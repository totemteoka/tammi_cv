import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, adminApi, brandsApi, setAuthToken, setEmployerId, type FeaturedBrand } from '../lib/api'
import { normalizePhone, useAuth } from '../lib/auth'
import '../cms.css'

type Tab = 'dashboard' | 'kyc' | 'lookup' | 'featured' | 'brands' | 'jobs' | 'orders' | 'consult'

type ConsultLeadRow = Awaited<ReturnType<typeof adminApi.consultList>>[number]

type BrandForm = {
  name: string
  industry: string
  jobsCount: string
  logoUrl: string
  coverUrl: string
  isFeatured: boolean
  isActive: boolean
  sortOrder: string
}

const emptyBrandForm = (): BrandForm => ({
  name: '',
  industry: 'Ngân hàng',
  jobsCount: '10',
  logoUrl: 'https://ui-avatars.com/api/?name=BR&background=00B14F&color=fff&bold=true',
  coverUrl: '',
  isFeatured: false,
  isActive: true,
  sortOrder: '0',
})

const BRAND_INDUSTRIES = [
  'Ngân hàng',
  'Bất động sản',
  'Xây dựng',
  'IT - Phần mềm',
  'Sản xuất',
  'Bảo hiểm',
  'Marketing',
  'Viễn thông',
  'Nhà hàng / Khách sạn',
]

type JobForm = {
  title: string
  description: string
  requirements: string
  benefits: string
  employmentType: string
  salaryMin: string
  salaryMax: string
  experienceLevel: string
  category: string
  city: string
  postingStatus: 'Draft' | 'Published' | 'Paused' | 'Closed'
  featuredOnHome: boolean
}

const emptyJobForm = (): JobForm => ({
  title: '',
  description: '',
  requirements: '',
  benefits: '',
  employmentType: 'FullTime',
  salaryMin: '',
  salaryMax: '',
  experienceLevel: '1-3 năm',
  category: 'IT / Phần mềm',
  city: 'Hà Nội',
  postingStatus: 'Published',
  featuredOnHome: true,
})

export default function CmsPage() {
  const { user, setSession, logout, refreshMe } = useAuth()
  const [tab, setTab] = useState<Tab>('dashboard')
  const [phone, setPhone] = useState('+84900000000')
  const [password, setPassword] = useState('Admin@123')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [dash, setDash] = useState<{
    pendingKyc: number
    pendingJobs: number
    pendingRevisions: number
    pendingOrders: number
    applications: number
    consultNew: number
  } | null>(null)
  const [consultRows, setConsultRows] = useState<ConsultLeadRow[]>([])
  const [consultFilter, setConsultFilter] = useState('Tất cả')
  const [kycRows, setKycRows] = useState<Awaited<ReturnType<typeof adminApi.kycList>>>([])
  const [moderation, setModeration] = useState<Awaited<ReturnType<typeof adminApi.moderationJobs>> | null>(
    null,
  )
  const [orders, setOrders] = useState<Awaited<ReturnType<typeof adminApi.orders>>>([])
  const [allJobs, setAllJobs] = useState<Awaited<ReturnType<typeof adminApi.jobs>>>([])
  const [note, setNote] = useState('')
  const [jobForm, setJobForm] = useState<JobForm>(emptyJobForm)
  const [editingJobId, setEditingJobId] = useState<string | null>(null)
  const [formMsg, setFormMsg] = useState('')
  const [brands, setBrands] = useState<FeaturedBrand[]>([])
  const [brandForm, setBrandForm] = useState<BrandForm>(emptyBrandForm)
  const [editingBrandId, setEditingBrandId] = useState<string | null>(null)
  const [brandMsg, setBrandMsg] = useState('')
  const [brandFilter, setBrandFilter] = useState('Tất cả')
  const [lookupMode, setLookupMode] = useState<'candidate' | 'employer'>('candidate')
  const [lookupPhone, setLookupPhone] = useState('')
  const [lookupBusy, setLookupBusy] = useState(false)
  const [lookupError, setLookupError] = useState('')
  const [candidateHits, setCandidateHits] = useState<
    Awaited<ReturnType<typeof adminApi.lookupCandidates>>['items']
  >([])
  const [employerHits, setEmployerHits] = useState<
    Awaited<ReturnType<typeof adminApi.lookupEmployers>>['items']
  >([])
  const [lookupDone, setLookupDone] = useState(false)
  const [managedAccountId, setManagedAccountId] = useState<string | null>(null)
  const [accountDetail, setAccountDetail] = useState<
    Awaited<ReturnType<typeof adminApi.getAccount>> | null
  >(null)
  const [manageBusy, setManageBusy] = useState(false)
  const [manageMsg, setManageMsg] = useState('')
  const [manageError, setManageError] = useState('')
  const [warnMessage, setWarnMessage] = useState('')
  const [manageListTab, setManageListTab] = useState<'cvs' | 'apps' | 'jobs' | 'warnings'>('cvs')
  const [selectedCvId, setSelectedCvId] = useState<string | null>(null)
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null)

  const isCms = user?.accountType === 'CmsStaff'

  const clearManagePanel = () => {
    setManagedAccountId(null)
    setAccountDetail(null)
    setManageMsg('')
    setManageError('')
    setWarnMessage('')
    setSelectedCvId(null)
    setSelectedAppId(null)
  }

  const openAccountManage = async (accountId: string, preferredTab?: 'cvs' | 'apps' | 'jobs' | 'warnings') => {
    setManageBusy(true)
    setManageError('')
    setManageMsg('')
    setManagedAccountId(accountId)
    try {
      const detail = await adminApi.getAccount(accountId)
      setAccountDetail(detail)
      if (preferredTab) {
        setManageListTab(preferredTab)
      } else if (detail.account.accountType === 'Employer') {
        setManageListTab('jobs')
      } else {
        setManageListTab('cvs')
      }
    } catch (err) {
      setAccountDetail(null)
      setManageError(err instanceof ApiError ? err.message : 'Không tải được chi tiết tài khoản')
    } finally {
      setManageBusy(false)
    }
  }

  const refreshManagedAccount = async () => {
    if (!managedAccountId) return
    const detail = await adminApi.getAccount(managedAccountId)
    setAccountDetail(detail)
    setCandidateHits((rows) =>
      rows.map((r) =>
        r.accountId === managedAccountId
          ? { ...r, accountStatus: detail.account.accountStatus }
          : r,
      ),
    )
    setEmployerHits((rows) =>
      rows.map((r) =>
        r.accountId === managedAccountId
          ? { ...r, accountStatus: detail.account.accountStatus }
          : r,
      ),
    )
  }

  const applyAccountStatus = async (accountStatus: 'Active' | 'Suspended' | 'Locked') => {
    if (!managedAccountId) return
    const labels = { Active: 'mở lại', Suspended: 'tạm đình chỉ', Locked: 'khoá' }
    if (!window.confirm(`Xác nhận ${labels[accountStatus]} tài khoản này?`)) return
    setManageBusy(true)
    setManageError('')
    setManageMsg('')
    try {
      await adminApi.setAccountStatus(managedAccountId, { accountStatus })
      await refreshManagedAccount()
      setManageMsg(
        accountStatus === 'Active'
          ? 'Đã mở khoá / kích hoạt tài khoản. User có thể đăng nhập lại.'
          : accountStatus === 'Locked'
            ? 'Đã khoá tài khoản — user không thể đăng nhập OTP.'
            : 'Đã tạm đình chỉ tài khoản.',
      )
    } catch (err) {
      setManageError(err instanceof ApiError ? err.message : 'Cập nhật trạng thái thất bại')
    } finally {
      setManageBusy(false)
    }
  }

  const sendWarn = async (kind: 'update_profile' | 'general' = 'update_profile') => {
    if (!managedAccountId) return
    setManageBusy(true)
    setManageError('')
    setManageMsg('')
    try {
      await adminApi.warnAccount(managedAccountId, {
        kind,
        message: warnMessage.trim() || undefined,
      })
      setWarnMessage('')
      await refreshManagedAccount()
      setManageListTab('warnings')
      setManageMsg(
        kind === 'update_profile'
          ? 'Đã gửi cảnh báo cập nhật thông tin.'
          : 'Đã gửi cảnh báo chung.',
      )
    } catch (err) {
      setManageError(err instanceof ApiError ? err.message : 'Gửi cảnh báo thất bại')
    } finally {
      setManageBusy(false)
    }
  }

  const loadAll = async () => {
    setBusy(true)
    setError('')
    try {
      const [d, k, m, o, jobs, brandData, consult] = await Promise.all([
        adminApi.dashboard(),
        adminApi.kycList(),
        adminApi.moderationJobs(),
        adminApi.orders(),
        adminApi.jobs(),
        brandsApi.adminList(),
        adminApi.consultList(),
      ])
      setDash(d)
      setKycRows(k)
      setModeration(m)
      setOrders(o)
      setAllJobs(jobs)
      setBrands(brandData.items)
      setConsultRows(consult)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không tải được dữ liệu CMS')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    document.title = 'Tammi Jobs — Quản trị'
    if (isCms) void loadAll()
    return () => {
      document.title = 'TopCV - CV xịn việc làm chất - Tạo CV & Tìm việc miễn phí'
    }
  }, [isCms])

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const data = await adminApi.login(normalizePhone(phone), password)
      setEmployerId(null)
      setSession({
        token: data.token,
        account: data.account,
        memberships: [],
        displayName: 'CMS Staff',
      })
      await refreshMe()
    } catch (err) {
      setAuthToken(null)
      setError(err instanceof ApiError ? err.message : 'Đăng nhập CMS thất bại')
    } finally {
      setBusy(false)
    }
  }

  if (!isCms) {
    return (
      <div className="cms">
        <div className="cms-login">
          <form className="cms-login__card" onSubmit={handleLogin}>
            <h1>Tammi Jobs</h1>
            <p>Cổng quản trị riêng — không dùng OTP ứng viên/NTD.</p>
            {error && <div className="cms-error">{error}</div>}
            <label className="cms-field">
              Số điện thoại
              <input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </label>
            <label className="cms-field">
              Mật khẩu
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <button className="cms-btn cms-btn--primary" type="submit" disabled={busy} style={{ width: '100%' }}>
              {busy ? 'Đang đăng nhập...' : 'Đăng nhập CMS'}
            </button>
            <p style={{ marginTop: 14, fontSize: 12, color: '#5b6b7c' }}>
              Demo: <code>+84900000000</code> / <code>Admin@123</code>
            </p>
            <p style={{ marginTop: 8 }}>
              <Link to="/">← Về trang ứng viên</Link>
              {' · '}
              <Link to="/tuyendung">Nhà tuyển dụng</Link>
            </p>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="cms">
      <div className="cms-shell">
        <aside className="cms-side">
          <div className="cms-brand">
            Tammi <span>Jobs</span>
          </div>
          {(
            [
              ['dashboard', 'Dashboard'],
              ['kyc', 'KYC doanh nghiệp'],
              ['lookup', 'Tra cứu SĐT'],
              ['featured', 'Tin nổi bật (trang chủ)'],
              ['brands', 'Thương hiệu nổi bật'],
              ['jobs', 'Duyệt tin (admin)'],
              ['orders', 'Thanh toán'],
              ['consult', 'Tư vấn NTD'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`cms-nav-btn${tab === id ? ' active' : ''}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
          <div className="cms-side__foot">
            <div>{user.phone}</div>
            <button type="button" className="cms-btn" onClick={() => void loadAll()} disabled={busy}>
              Làm mới
            </button>
            <button type="button" className="cms-btn" onClick={logout}>
              Đăng xuất
            </button>
            <Link className="cms-link" to="/">
              Trang ứng viên
            </Link>
            <Link className="cms-link" to="/tuyendung">
              Trang nhà tuyển dụng
            </Link>
          </div>
        </aside>

        <main className="cms-main">
          <div className="cms-top">
            <div>
              <h1>
                {tab === 'dashboard' && 'Dashboard vận hành'}
                {tab === 'kyc' && 'Hàng đợi KYC'}
                {tab === 'lookup' && 'Tra cứu theo số điện thoại'}
                {tab === 'featured' && 'Tin nổi bật — trang chủ'}
                {tab === 'brands' && 'Thương hiệu nổi bật — theo ngành'}
                {tab === 'jobs' && 'Duyệt tin (Admin CMS)'}
                {tab === 'orders' && 'Đối soát chuyển khoản'}
                {tab === 'consult' && 'Tư vấn nhà tuyển dụng'}
              </h1>
              <p>
                {tab === 'featured'
                  ? 'Quản trị khu vực Việc làm nổi bật trên trang ứng viên — thêm mới / chỉnh sửa / ẩn-hiện.'
                  : tab === 'brands'
                    ? 'Quản trị khối Thương hiệu lớn tiêu biểu (Pro) — lọc theo ngành nghề, gắn featured.'
                    : tab === 'lookup'
                      ? 'Tìm ứng viên hoặc doanh nghiệp theo SĐT (hỗ trợ 09… / +84…).'
                      : tab === 'consult'
                        ? 'Yêu cầu tư vấn từ form /tuyendung — tối đa 3 lần / tài khoản / 24 giờ.'
                        : 'Cổng admin — NTD quản trị tin của mình ở trang client `/tuyendung/tin-dang`.'}
              </p>
            </div>
          </div>

          {error && <div className="cms-error">{error}</div>}

          {tab === 'lookup' && (
            <div className="cms-panel">
              <div className="cms-actions" style={{ marginBottom: 16 }}>
                <button
                  type="button"
                  className={`cms-btn${lookupMode === 'candidate' ? ' cms-btn--primary' : ''}`}
                  onClick={() => {
                    setLookupMode('candidate')
                    setLookupDone(false)
                    setLookupError('')
                    setCandidateHits([])
                    setEmployerHits([])
                    clearManagePanel()
                  }}
                >
                  Tra cứu ứng viên
                </button>
                <button
                  type="button"
                  className={`cms-btn${lookupMode === 'employer' ? ' cms-btn--primary' : ''}`}
                  onClick={() => {
                    setLookupMode('employer')
                    setLookupDone(false)
                    setLookupError('')
                    setCandidateHits([])
                    setEmployerHits([])
                    clearManagePanel()
                  }}
                >
                  Tra cứu doanh nghiệp
                </button>
              </div>

              <form
                className="cms-job-form"
                onSubmit={async (e) => {
                  e.preventDefault()
                  setLookupBusy(true)
                  setLookupError('')
                  setLookupDone(false)
                  clearManagePanel()
                  try {
                    const phoneQ = normalizePhone(lookupPhone)
                    if (lookupMode === 'candidate') {
                      const data = await adminApi.lookupCandidates(phoneQ)
                      setCandidateHits(data.items)
                      setEmployerHits([])
                    } else {
                      const data = await adminApi.lookupEmployers(phoneQ)
                      setEmployerHits(data.items)
                      setCandidateHits([])
                    }
                    setLookupDone(true)
                  } catch (err) {
                    setLookupError(err instanceof ApiError ? err.message : 'Tra cứu thất bại')
                    setCandidateHits([])
                    setEmployerHits([])
                    setLookupDone(true)
                  } finally {
                    setLookupBusy(false)
                  }
                }}
              >
                <label className="cms-field">
                  Số điện thoại {lookupMode === 'candidate' ? 'ứng viên' : 'chủ DN / HR'}
                  <input
                    value={lookupPhone}
                    onChange={(e) => setLookupPhone(e.target.value)}
                    placeholder={lookupMode === 'candidate' ? '0901112233' : '0902223344'}
                    required
                  />
                </label>
                <div className="cms-actions">
                  <button type="submit" className="cms-btn cms-btn--primary" disabled={lookupBusy}>
                    {lookupBusy ? 'Đang tìm...' : 'Tra cứu'}
                  </button>
                </div>
              </form>

              {lookupError && <div className="cms-error" style={{ marginTop: 12 }}>{lookupError}</div>}

              {lookupDone && lookupMode === 'candidate' && (
                <>
                  <h2 style={{ marginTop: 24 }}>
                    Kết quả ứng viên ({candidateHits.length})
                  </h2>
                  {candidateHits.length === 0 ? (
                    <p className="cms-empty">Không tìm thấy ứng viên với SĐT này.</p>
                  ) : (
                    <table className="cms-table">
                      <thead>
                        <tr>
                          <th>SĐT / Email</th>
                          <th>Hồ sơ</th>
                          <th>CV / Ứng tuyển</th>
                          <th>Trạng thái</th>
                          <th>Quản trị</th>
                        </tr>
                      </thead>
                      <tbody>
                        {candidateHits.map((row) => (
                          <tr
                            key={row.accountId}
                            className={managedAccountId === row.accountId ? 'cms-row--active' : undefined}
                          >
                            <td>
                              <strong>{row.phone}</strong>
                              <div className="cms-cell-sub">{row.email || '—'}</div>
                            </td>
                            <td>
                              <strong>{row.profile?.displayName || 'Chưa có tên'}</strong>
                              <div className="cms-cell-sub">
                                {[row.profile?.headline, row.profile?.currentCity]
                                  .filter(Boolean)
                                  .join(' · ') || 'Chưa cập nhật hồ sơ'}
                              </div>
                              {row.profile?.preferredIndustries?.length ? (
                                <div className="cms-cell-sub">
                                  Ngành: {row.profile.preferredIndustries.join(', ')}
                                </div>
                              ) : null}
                            </td>
                            <td>
                              {row.cvCount} CV · {row.applicationCount} đơn
                            </td>
                            <td>
                              <span className="cms-badge">{row.accountStatus}</span>
                              <div className="cms-cell-sub">
                                Login:{' '}
                                {row.lastLoginAt
                                  ? new Date(row.lastLoginAt).toLocaleString('vi-VN')
                                  : '—'}
                              </div>
                            </td>
                            <td>
                              <div className="cms-actions cms-actions--compact">
                                <button
                                  type="button"
                                  className="cms-btn cms-btn--primary"
                                  disabled={manageBusy && managedAccountId === row.accountId}
                                  onClick={() => void openAccountManage(row.accountId, 'cvs')}
                                >
                                  Quản trị
                                </button>
                                <button
                                  type="button"
                                  className="cms-btn"
                                  onClick={() => void openAccountManage(row.accountId, 'cvs')}
                                >
                                  List CV
                                </button>
                                <button
                                  type="button"
                                  className="cms-btn"
                                  onClick={() => void openAccountManage(row.accountId, 'apps')}
                                >
                                  Đơn XT
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </>
              )}

              {lookupDone && lookupMode === 'employer' && (
                <>
                  <h2 style={{ marginTop: 24 }}>
                    Kết quả doanh nghiệp ({employerHits.length})
                  </h2>
                  {employerHits.length === 0 ? (
                    <p className="cms-empty">Không tìm thấy doanh nghiệp với SĐT này.</p>
                  ) : (
                    <table className="cms-table">
                      <thead>
                        <tr>
                          <th>SĐT / Email</th>
                          <th>Doanh nghiệp</th>
                          <th>KYC / Tin</th>
                          <th>Vai trò</th>
                          <th>Quản trị</th>
                        </tr>
                      </thead>
                      <tbody>
                        {employerHits.map((row) =>
                          row.employers.length === 0 ? (
                            <tr
                              key={row.accountId}
                              className={managedAccountId === row.accountId ? 'cms-row--active' : undefined}
                            >
                              <td>
                                <strong>{row.phone}</strong>
                                <div className="cms-cell-sub">{row.email || '—'}</div>
                                <div className="cms-cell-sub">
                                  <span className="cms-badge">{row.accountStatus}</span>
                                </div>
                              </td>
                              <td colSpan={3}>
                                <span className="cms-empty">
                                  Có tài khoản Employer nhưng chưa gắn tenant DN.
                                </span>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="cms-btn cms-btn--primary"
                                  onClick={() => void openAccountManage(row.accountId, 'warnings')}
                                >
                                  Quản trị
                                </button>
                              </td>
                            </tr>
                          ) : (
                            row.employers.map((em, idx) => (
                              <tr
                                key={`${row.accountId}-${em.employerId}`}
                                className={managedAccountId === row.accountId ? 'cms-row--active' : undefined}
                              >
                                <td>
                                  {idx === 0 ? (
                                    <>
                                      <strong>{row.phone}</strong>
                                      <div className="cms-cell-sub">{row.email || '—'}</div>
                                      <div className="cms-cell-sub">
                                        <span className="cms-badge">{row.accountStatus}</span>
                                      </div>
                                    </>
                                  ) : (
                                    <span className="cms-cell-sub">↳ cùng TK</span>
                                  )}
                                </td>
                                <td>
                                  <strong>{em.brandName || em.legalName}</strong>
                                  <div className="cms-cell-sub">{em.legalName}</div>
                                  <div className="cms-cell-sub">
                                    MST: {em.taxCode || '—'} · ĐD: {em.representative || '—'}
                                  </div>
                                </td>
                                <td>
                                  <span className="cms-badge">{em.verificationStatus}</span>
                                  <div className="cms-cell-sub">
                                    KYC: {em.latestKyc?.reviewStatus || 'Chưa có'}
                                  </div>
                                  <div className="cms-cell-sub">
                                    {em.jobCount} tin · {em.memberCount} thành viên
                                  </div>
                                </td>
                                <td>{em.membershipRole}</td>
                                <td>
                                  {idx === 0 ? (
                                    <div className="cms-actions cms-actions--compact">
                                      <button
                                        type="button"
                                        className="cms-btn cms-btn--primary"
                                        onClick={() => void openAccountManage(row.accountId, 'jobs')}
                                      >
                                        Quản trị
                                      </button>
                                      <button
                                        type="button"
                                        className="cms-btn"
                                        onClick={() => void openAccountManage(row.accountId, 'jobs')}
                                      >
                                        List tin
                                      </button>
                                    </div>
                                  ) : null}
                                </td>
                              </tr>
                            ))
                          ),
                        )}
                      </tbody>
                    </table>
                  )}
                </>
              )}

              {managedAccountId && (
                <div className="cms-manage">
                  <div className="cms-manage__head">
                    <h2>Quản trị tài khoản</h2>
                    <button type="button" className="cms-btn" onClick={clearManagePanel}>
                      Đóng
                    </button>
                  </div>

                  {manageBusy && !accountDetail ? (
                    <p className="cms-empty">Đang tải chi tiết...</p>
                  ) : null}
                  {manageError ? <div className="cms-error">{manageError}</div> : null}
                  {manageMsg ? (
                    <p className="cms-empty" style={{ color: '#0f6e56' }}>
                      {manageMsg}
                    </p>
                  ) : null}

                  {accountDetail && (
                    <>
                      <div className="cms-manage__meta">
                        <div>
                          <strong>{accountDetail.account.phone}</strong>
                          <div className="cms-cell-sub">{accountDetail.account.email || '—'}</div>
                          <div className="cms-cell-sub">
                            {accountDetail.account.accountType} · tạo{' '}
                            {new Date(accountDetail.account.createdAt).toLocaleString('vi-VN')}
                          </div>
                        </div>
                        <div>
                          <span className="cms-badge">{accountDetail.account.accountStatus}</span>
                          <div className="cms-cell-sub">
                            Login:{' '}
                            {accountDetail.account.lastLoginAt
                              ? new Date(accountDetail.account.lastLoginAt).toLocaleString('vi-VN')
                              : '—'}
                          </div>
                          {accountDetail.profile ? (
                            <div className="cms-cell-sub">
                              UV: {accountDetail.profile.displayName || 'Chưa có tên'}
                              {accountDetail.profile.currentCity
                                ? ` · ${accountDetail.profile.currentCity}`
                                : ''}
                            </div>
                          ) : null}
                          {accountDetail.employers?.length ? (
                            <div className="cms-cell-sub">
                              DN:{' '}
                              {accountDetail.employers
                                .map((e) => e.brandName || e.legalName)
                                .join(', ')}
                            </div>
                          ) : null}
                        </div>
                      </div>

                      <div className="cms-manage__actions">
                        <h3>Trạng thái tài khoản</h3>
                        <div className="cms-actions">
                          {accountDetail.account.accountStatus !== 'Locked' ? (
                            <button
                              type="button"
                              className="cms-btn cms-btn--danger"
                              disabled={manageBusy}
                              onClick={() => void applyAccountStatus('Locked')}
                            >
                              Khoá tài khoản
                            </button>
                          ) : null}
                          {accountDetail.account.accountStatus !== 'Suspended' ? (
                            <button
                              type="button"
                              className="cms-btn cms-btn--warn"
                              disabled={manageBusy}
                              onClick={() => void applyAccountStatus('Suspended')}
                            >
                              Tạm đình chỉ
                            </button>
                          ) : null}
                          {accountDetail.account.accountStatus !== 'Active' ? (
                            <button
                              type="button"
                              className="cms-btn cms-btn--primary"
                              disabled={manageBusy}
                              onClick={() => void applyAccountStatus('Active')}
                            >
                              {accountDetail.account.accountStatus === 'Locked'
                                ? 'Mở khoá tài khoản'
                                : 'Mở lại Active'}
                            </button>
                          ) : null}
                        </div>
                      </div>

                      <div className="cms-manage__actions">
                        <h3>Cảnh báo cập nhật thông tin</h3>
                        <label className="cms-field">
                          Nội dung (tuỳ chọn)
                          <textarea
                            value={warnMessage}
                            onChange={(e) => setWarnMessage(e.target.value)}
                            rows={3}
                            placeholder="VD: Hồ sơ thiếu headline / MST KYC chưa khớp..."
                          />
                        </label>
                        <div className="cms-actions">
                          <button
                            type="button"
                            className="cms-btn cms-btn--warn"
                            disabled={manageBusy}
                            onClick={() => void sendWarn('update_profile')}
                          >
                            Cảnh báo cập nhật TT
                          </button>
                          <button
                            type="button"
                            className="cms-btn"
                            disabled={manageBusy}
                            onClick={() => void sendWarn('general')}
                          >
                            Cảnh báo chung
                          </button>
                        </div>
                      </div>

                      <div className="cms-manage__lists">
                        <div className="cms-actions" style={{ marginBottom: 12 }}>
                          {accountDetail.account.accountType === 'Candidate' ? (
                            <>
                              <button
                                type="button"
                                className={`cms-btn${manageListTab === 'cvs' ? ' cms-btn--primary' : ''}`}
                                onClick={() => setManageListTab('cvs')}
                              >
                                List CV ({accountDetail.cvs.length})
                              </button>
                              <button
                                type="button"
                                className={`cms-btn${manageListTab === 'apps' ? ' cms-btn--primary' : ''}`}
                                onClick={() => setManageListTab('apps')}
                              >
                                Đơn ứng tuyển ({accountDetail.applications.length})
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className={`cms-btn${manageListTab === 'jobs' ? ' cms-btn--primary' : ''}`}
                              onClick={() => setManageListTab('jobs')}
                            >
                              List tin đăng ({accountDetail.jobs.length})
                            </button>
                          )}
                          <button
                            type="button"
                            className={`cms-btn${manageListTab === 'warnings' ? ' cms-btn--primary' : ''}`}
                            onClick={() => setManageListTab('warnings')}
                          >
                            Cảnh báo đã gửi ({accountDetail.warnings.length})
                          </button>
                        </div>

                        {manageListTab === 'cvs' && (
                          accountDetail.cvs.length === 0 ? (
                            <p className="cms-empty">Chưa có CV.</p>
                          ) : (
                            <>
                              <table className="cms-table">
                                <thead>
                                  <tr>
                                    <th>Tiêu đề</th>
                                    <th>Template</th>
                                    <th>Trạng thái</th>
                                    <th>Cập nhật</th>
                                    <th></th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {accountDetail.cvs.map((cv) => (
                                    <tr key={cv.id} className={selectedCvId === cv.id ? 'cms-row--active' : undefined}>
                                      <td>
                                        <strong>{cv.title}</strong>
                                        <div className="cms-cell-sub">{cv.sourceType}</div>
                                      </td>
                                      <td>{cv.templateName || '—'}</td>
                                      <td>
                                        <span className="cms-badge">{cv.draftStatus}</span>
                                      </td>
                                      <td>
                                        {new Date(cv.updatedAt).toLocaleString('vi-VN')}
                                      </td>
                                      <td>
                                        <button
                                          type="button"
                                          className="cms-btn"
                                          onClick={() => {
                                            setSelectedCvId(cv.id)
                                            setSelectedAppId(null)
                                          }}
                                        >
                                          Xem chi tiết
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              {selectedCvId && (() => {
                                const cv = accountDetail.cvs.find((c) => c.id === selectedCvId)
                                if (!cv) return null
                                const content = cv.content || {}
                                const skills = Array.isArray(content.skills)
                                  ? (content.skills as string[]).join(', ')
                                  : typeof content.skills === 'string'
                                    ? content.skills
                                    : '—'
                                return (
                                  <div className="cms-detail-box">
                                    <div className="cms-manage__head">
                                      <h3>Chi tiết CV — {cv.title}</h3>
                                      <button type="button" className="cms-btn" onClick={() => setSelectedCvId(null)}>
                                        Đóng
                                      </button>
                                    </div>
                                    <div className="cms-detail-grid">
                                      <div><span>Họ tên</span><strong>{String(content.fullName || accountDetail.profile?.displayName || '—')}</strong></div>
                                      <div><span>Chức danh</span><strong>{String(content.title || content.headline || '—')}</strong></div>
                                      <div><span>Email</span><strong>{String(content.email || accountDetail.account.email || '—')}</strong></div>
                                      <div><span>SĐT</span><strong>{String(content.phone || accountDetail.account.phone)}</strong></div>
                                      <div><span>Template</span><strong>{cv.templateName || cv.templateCode || '—'}</strong></div>
                                      <div><span>Trạng thái</span><strong>{cv.draftStatus}</strong></div>
                                      <div className="cms-detail-grid__full"><span>Tóm tắt</span><strong>{String(content.summary || '—')}</strong></div>
                                      <div className="cms-detail-grid__full"><span>Kỹ năng</span><strong>{skills}</strong></div>
                                      {content.experience ? (
                                        <div className="cms-detail-grid__full">
                                          <span>Kinh nghiệm</span>
                                          <pre className="cms-pre">{typeof content.experience === 'string' ? content.experience : JSON.stringify(content.experience, null, 2)}</pre>
                                        </div>
                                      ) : null}
                                      {content.education ? (
                                        <div className="cms-detail-grid__full">
                                          <span>Học vấn</span>
                                          <pre className="cms-pre">{typeof content.education === 'string' ? content.education : JSON.stringify(content.education, null, 2)}</pre>
                                        </div>
                                      ) : null}
                                      <div className="cms-detail-grid__full">
                                        <span>Raw content</span>
                                        <pre className="cms-pre">{JSON.stringify(content, null, 2)}</pre>
                                      </div>
                                    </div>
                                  </div>
                                )
                              })()}
                            </>
                          )
                        )}

                        {manageListTab === 'apps' && (
                          accountDetail.applications.length === 0 ? (
                            <p className="cms-empty">Chưa có đơn ứng tuyển.</p>
                          ) : (
                            <>
                              <p className="cms-empty" style={{ marginBottom: 10 }}>
                                Khi ứng viên nộp hồ sơ: hệ thống tạo đơn (mã xác nhận + snapshot CV), thông báo cho ứng viên
                                và gửi thông báo <strong>NEW_APPLICATION</strong> tới các thành viên DN đang Active.
                              </p>
                              <table className="cms-table">
                                <thead>
                                  <tr>
                                    <th>Mã xác nhận</th>
                                    <th>Tin / DN</th>
                                    <th>Trạng thái</th>
                                    <th>Nộp</th>
                                    <th></th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {accountDetail.applications.map((app) => (
                                    <tr key={app.id} className={selectedAppId === app.id ? 'cms-row--active' : undefined}>
                                      <td>
                                        <strong>{app.confirmationCode}</strong>
                                        <div className="cms-cell-sub">{app.sourceChannel || 'Web'}</div>
                                      </td>
                                      <td>
                                        {app.jobTitle}
                                        <div className="cms-cell-sub">{app.employerName}</div>
                                      </td>
                                      <td>
                                        <span className="cms-badge">{app.canonicalStatus}</span>
                                      </td>
                                      <td>
                                        {new Date(app.submittedAt).toLocaleString('vi-VN')}
                                      </td>
                                      <td>
                                        <button
                                          type="button"
                                          className="cms-btn"
                                          onClick={() => {
                                            setSelectedAppId(app.id)
                                            setSelectedCvId(null)
                                          }}
                                        >
                                          Xem đơn
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              {selectedAppId && (() => {
                                const app = accountDetail.applications.find((a) => a.id === selectedAppId)
                                if (!app) return null
                                const snap = app.snapshotPreview || {}
                                const snapContent =
                                  snap.contentJson && typeof snap.contentJson === 'object'
                                    ? (snap.contentJson as Record<string, unknown>)
                                    : snap
                                return (
                                  <div className="cms-detail-box">
                                    <div className="cms-manage__head">
                                      <h3>Đơn ứng tuyển — {app.confirmationCode}</h3>
                                      <button type="button" className="cms-btn" onClick={() => setSelectedAppId(null)}>
                                        Đóng
                                      </button>
                                    </div>
                                    <div className="cms-detail-grid">
                                      <div><span>Vị trí</span><strong>{app.jobTitle}</strong></div>
                                      <div><span>Doanh nghiệp</span><strong>{app.employerName}</strong></div>
                                      <div><span>Trạng thái</span><strong>{app.canonicalStatus}</strong></div>
                                      <div><span>Kênh</span><strong>{app.sourceChannel || 'Web'}</strong></div>
                                      <div><span>Địa điểm tin</span><strong>{app.jobCity || '—'}</strong></div>
                                      <div><span>Ngành tin</span><strong>{app.jobCategory || '—'}</strong></div>
                                      <div className="cms-detail-grid__full">
                                        <span>CV snapshot lúc nộp</span>
                                        <pre className="cms-pre">{JSON.stringify(snapContent, null, 2)}</pre>
                                      </div>
                                      {app.screeningAnswers?.length ? (
                                        <div className="cms-detail-grid__full">
                                          <span>Câu hỏi sàng lọc</span>
                                          <ul>
                                            {app.screeningAnswers.map((a) => (
                                              <li key={a.questionId}>
                                                <code>{a.questionId}</code>: {a.answerValue}
                                              </li>
                                            ))}
                                          </ul>
                                        </div>
                                      ) : null}
                                      {app.history?.length ? (
                                        <div className="cms-detail-grid__full">
                                          <span>Lịch sử trạng thái</span>
                                          <ul>
                                            {app.history.map((h, idx) => (
                                              <li key={`${h.toStatus}-${idx}`}>
                                                {h.fromStatus || '—'} → <strong>{h.toStatus}</strong>
                                                {h.note ? ` — ${h.note}` : ''} ({new Date(h.changedAt).toLocaleString('vi-VN')})
                                              </li>
                                            ))}
                                          </ul>
                                        </div>
                                      ) : null}
                                    </div>
                                  </div>
                                )
                              })()}
                            </>
                          )
                        )}

                        {manageListTab === 'jobs' && (
                          accountDetail.jobs.length === 0 ? (
                            <p className="cms-empty">Chưa có tin đăng.</p>
                          ) : (
                            <table className="cms-table">
                              <thead>
                                <tr>
                                  <th>Tiêu đề</th>
                                  <th>DN / Địa điểm</th>
                                  <th>Trạng thái</th>
                                  <th>Cập nhật</th>
                                </tr>
                              </thead>
                              <tbody>
                                {accountDetail.jobs.map((job) => (
                                  <tr key={job.id}>
                                    <td>
                                      <strong>{job.title}</strong>
                                      <div className="cms-cell-sub">{job.category || '—'}</div>
                                    </td>
                                    <td>
                                      {job.employerName}
                                      <div className="cms-cell-sub">{job.city || '—'}</div>
                                    </td>
                                    <td>
                                      <span className="cms-badge">{job.postingStatus}</span>
                                    </td>
                                    <td>
                                      {new Date(job.updatedAt).toLocaleString('vi-VN')}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )
                        )}

                        {manageListTab === 'warnings' && (
                          accountDetail.warnings.length === 0 ? (
                            <p className="cms-empty">Chưa gửi cảnh báo nào.</p>
                          ) : (
                            <table className="cms-table">
                              <thead>
                                <tr>
                                  <th>Tiêu đề</th>
                                  <th>Nội dung</th>
                                  <th>Trạng thái</th>
                                  <th>Thời gian</th>
                                </tr>
                              </thead>
                              <tbody>
                                {accountDetail.warnings.map((w) => (
                                  <tr key={w.id}>
                                    <td>
                                      <strong>{w.title}</strong>
                                      <div className="cms-cell-sub">{w.eventType}</div>
                                    </td>
                                    <td>{w.body}</td>
                                    <td>
                                      <span className="cms-badge">{w.deliveryStatus}</span>
                                    </td>
                                    <td>
                                      {new Date(w.createdAt).toLocaleString('vi-VN')}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'featured' && (
            <div className="cms-panel">
              <h2>{editingJobId ? 'Sửa tin nổi bật' : 'Thêm tin nổi bật'}</h2>
              {formMsg && <p className="cms-empty" style={{ color: '#0f6e56', marginBottom: 12 }}>{formMsg}</p>}
              <form
                className="cms-job-form"
                onSubmit={async (e) => {
                  e.preventDefault()
                  setBusy(true)
                  setError('')
                  setFormMsg('')
                  const payload = {
                    title: jobForm.title.trim(),
                    description: jobForm.description.trim(),
                    requirements: jobForm.requirements.trim(),
                    benefits: jobForm.benefits.trim(),
                    employmentType: jobForm.employmentType,
                    salaryMin: jobForm.salaryMin ? Number(jobForm.salaryMin.replace(/\D/g, '')) : null,
                    salaryMax: jobForm.salaryMax ? Number(jobForm.salaryMax.replace(/\D/g, '')) : null,
                    experienceLevel: jobForm.experienceLevel || null,
                    category: jobForm.category || null,
                    city: jobForm.city || null,
                    postingStatus: jobForm.postingStatus,
                    featuredOnHome:
                      jobForm.postingStatus === 'Published' ? jobForm.featuredOnHome : false,
                  }
                  try {
                    if (editingJobId) {
                      await adminApi.updateJob(editingJobId, payload)
                      setFormMsg(
                        payload.featuredOnHome
                          ? 'Đã cập nhật — tin đang hiện ở «Việc làm nổi bật» trang chủ.'
                          : 'Đã cập nhật tin.',
                      )
                    } else {
                      await adminApi.createJob(payload)
                      setFormMsg(
                        payload.featuredOnHome
                          ? 'Đã tạo tin và gắn nổi bật trang chủ.'
                          : 'Đã tạo tin (Published, chưa gắn nổi bật).',
                      )
                    }
                    setJobForm(emptyJobForm())
                    setEditingJobId(null)
                    await loadAll()
                  } catch (err) {
                    setError(err instanceof ApiError ? err.message : 'Lưu tin thất bại')
                  } finally {
                    setBusy(false)
                  }
                }}
              >
                <div className="cms-job-form__grid">
                  <label className="cms-field">
                    Tiêu đề tin *
                    <input
                      required
                      value={jobForm.title}
                      onChange={(e) => setJobForm((f) => ({ ...f, title: e.target.value }))}
                      placeholder="Frontend Developer (React)"
                    />
                  </label>
                  <label className="cms-field">
                    Thành phố
                    <input
                      value={jobForm.city}
                      onChange={(e) => setJobForm((f) => ({ ...f, city: e.target.value }))}
                      placeholder="Hà Nội"
                    />
                  </label>
                  <label className="cms-field">
                    Ngành nghề
                    <input
                      value={jobForm.category}
                      onChange={(e) => setJobForm((f) => ({ ...f, category: e.target.value }))}
                    />
                  </label>
                  <label className="cms-field">
                    Kinh nghiệm
                    <input
                      value={jobForm.experienceLevel}
                      onChange={(e) => setJobForm((f) => ({ ...f, experienceLevel: e.target.value }))}
                    />
                  </label>
                  <label className="cms-field">
                    Lương tối thiểu (VND)
                    <input
                      value={jobForm.salaryMin}
                      onChange={(e) => setJobForm((f) => ({ ...f, salaryMin: e.target.value }))}
                      placeholder="15000000"
                    />
                  </label>
                  <label className="cms-field">
                    Lương tối đa (VND)
                    <input
                      value={jobForm.salaryMax}
                      onChange={(e) => setJobForm((f) => ({ ...f, salaryMax: e.target.value }))}
                      placeholder="25000000"
                    />
                  </label>
                  <label className="cms-field">
                    Loại hình
                    <select
                      value={jobForm.employmentType}
                      onChange={(e) => setJobForm((f) => ({ ...f, employmentType: e.target.value }))}
                    >
                      <option value="FullTime">Full-time</option>
                      <option value="PartTime">Part-time</option>
                      <option value="Contract">Contract</option>
                      <option value="Internship">Internship</option>
                    </select>
                  </label>
                  <label className="cms-field">
                    Trạng thái đăng
                    <select
                      value={jobForm.postingStatus}
                      onChange={(e) =>
                        setJobForm((f) => ({
                          ...f,
                          postingStatus: e.target.value as JobForm['postingStatus'],
                        }))
                      }
                    >
                      <option value="Published">Published (công khai)</option>
                      <option value="Paused">Paused (ẩn tạm)</option>
                      <option value="Draft">Draft</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </label>
                </div>
                <label
                  className="cms-field"
                  style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}
                >
                  <input
                    type="checkbox"
                    checked={jobForm.featuredOnHome && jobForm.postingStatus === 'Published'}
                    disabled={jobForm.postingStatus !== 'Published'}
                    onChange={(e) =>
                      setJobForm((f) => ({ ...f, featuredOnHome: e.target.checked }))
                    }
                  />
                  Hiện ở khối «Việc làm nổi bật» trên trang chủ
                </label>
                <label className="cms-field">
                  Mô tả công việc *
                  <textarea
                    required
                    rows={4}
                    value={jobForm.description}
                    onChange={(e) => setJobForm((f) => ({ ...f, description: e.target.value }))}
                  />
                </label>
                <label className="cms-field">
                  Yêu cầu
                  <textarea
                    rows={3}
                    value={jobForm.requirements}
                    onChange={(e) => setJobForm((f) => ({ ...f, requirements: e.target.value }))}
                  />
                </label>
                <label className="cms-field">
                  Quyền lợi
                  <textarea
                    rows={2}
                    value={jobForm.benefits}
                    onChange={(e) => setJobForm((f) => ({ ...f, benefits: e.target.value }))}
                  />
                </label>
                <div className="cms-actions" style={{ marginTop: 8 }}>
                  <button type="submit" className="cms-btn cms-btn--primary" disabled={busy}>
                    {busy ? 'Đang lưu...' : editingJobId ? 'Cập nhật tin' : 'Thêm tin mới'}
                  </button>
                  {editingJobId && (
                    <button
                      type="button"
                      className="cms-btn"
                      onClick={() => {
                        setEditingJobId(null)
                        setJobForm(emptyJobForm())
                        setFormMsg('')
                      }}
                    >
                      Huỷ sửa
                    </button>
                  )}
                </div>
              </form>

              <h2 style={{ marginTop: 28 }}>
                Danh sách tin ({allJobs.length}) — badge «Nổi bật» = hiện trang chủ; «Published» chỉ
                có ở Xem tất cả
              </h2>
              <p className="cms-empty" style={{ marginBottom: 12 }}>
                Sau khi <strong>Gắn nổi bật</strong>, mở trang chủ → khối «Việc làm nổi bật» (chip lọc
                để «Ngẫu nhiên»).
              </p>
              {allJobs.length === 0 ? (
                <p className="cms-empty">Chưa có tin. Thêm mới bằng form trên.</p>
              ) : (
                <table className="cms-table">
                  <thead>
                    <tr>
                      <th>Tiêu đề</th>
                      <th>Thành phố</th>
                      <th>Ngành</th>
                      <th>Lương</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allJobs.map((job) => (
                      <tr key={job.id}>
                        <td>
                          <strong>{job.title}</strong>
                          <div className="cms-cell-sub">
                            {job.employer.brandName ?? job.employer.legalName}
                          </div>
                        </td>
                        <td>{job.city ?? '—'}</td>
                        <td>{job.category ?? '—'}</td>
                        <td>
                          {job.salaryMin != null || job.salaryMax != null
                            ? `${job.salaryMin?.toLocaleString('vi-VN') ?? '?'} – ${job.salaryMax?.toLocaleString('vi-VN') ?? '?'}`
                            : 'Thoả thuận'}
                        </td>
                        <td>
                          <span className="cms-badge">
                            {job.postingStatus !== 'Published'
                              ? job.postingStatus
                              : job.featuredOnHome
                                ? 'Nổi bật'
                                : 'Published'}
                          </span>
                        </td>
                        <td>
                          <div className="cms-actions">
                            <button
                              type="button"
                              className="cms-btn cms-btn--primary"
                              disabled={busy}
                              onClick={() => {
                                setEditingJobId(job.id)
                                setJobForm({
                                  title: job.title,
                                  description: job.description || '',
                                  requirements: job.requirements || '',
                                  benefits: job.benefits || '',
                                  employmentType: job.employmentType || 'FullTime',
                                  salaryMin: job.salaryMin != null ? String(job.salaryMin) : '',
                                  salaryMax: job.salaryMax != null ? String(job.salaryMax) : '',
                                  experienceLevel: job.experienceLevel || '',
                                  category: job.category || '',
                                  city: job.city || '',
                                  postingStatus:
                                    job.postingStatus === 'Published' ||
                                    job.postingStatus === 'Paused' ||
                                    job.postingStatus === 'Draft' ||
                                    job.postingStatus === 'Closed'
                                      ? job.postingStatus
                                      : 'Published',
                                  featuredOnHome: Boolean(job.featuredOnHome),
                                })
                                setFormMsg('')
                                window.scrollTo({ top: 0, behavior: 'smooth' })
                              }}
                            >
                              Sửa
                            </button>
                            {job.postingStatus === 'Published' && job.featuredOnHome ? (
                              <button
                                type="button"
                                className="cms-btn"
                                disabled={busy}
                                onClick={async () => {
                                  setBusy(true)
                                  setError('')
                                  try {
                                    await adminApi.updateJob(job.id, {
                                      postingStatus: 'Published',
                                      featuredOnHome: false,
                                    })
                                    setFormMsg(
                                      `Đã bỏ «${job.title}» khỏi nổi bật (vẫn hiện ở Xem tất cả).`,
                                    )
                                    await loadAll()
                                  } catch (err) {
                                    setError(err instanceof ApiError ? err.message : 'Ẩn tin thất bại')
                                  } finally {
                                    setBusy(false)
                                  }
                                }}
                              >
                                Bỏ nổi bật
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="cms-btn cms-btn--primary"
                                disabled={busy}
                                onClick={async () => {
                                  setBusy(true)
                                  setError('')
                                  setFormMsg('')
                                  try {
                                    await adminApi.updateJob(job.id, {
                                      postingStatus: 'Published',
                                      featuredOnHome: true,
                                    })
                                    setFormMsg(`Đã gắn «${job.title}» lên Việc làm nổi bật.`)
                                    await loadAll()
                                  } catch (err) {
                                    const msg =
                                      err instanceof ApiError ? err.message : 'Hiện tin thất bại'
                                    setError(msg)
                                    setFormMsg('')
                                    window.scrollTo({ top: 0, behavior: 'smooth' })
                                  } finally {
                                    setBusy(false)
                                  }
                                }}
                              >
                                Gắn nổi bật
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {tab === 'brands' && (
            <div className="cms-panel">
              <h2>{editingBrandId ? 'Sửa thương hiệu' : 'Thêm thương hiệu Pro'}</h2>
              {brandMsg && (
                <p className="cms-empty" style={{ color: '#0f6e56', marginBottom: 12 }}>
                  {brandMsg}
                </p>
              )}
              <form
                className="cms-job-form"
                onSubmit={async (e) => {
                  e.preventDefault()
                  setBusy(true)
                  setError('')
                  setBrandMsg('')
                  const payload = {
                    name: brandForm.name.trim(),
                    industry: brandForm.industry.trim(),
                    jobsCount: Number(brandForm.jobsCount.replace(/\D/g, '')) || 0,
                    logoUrl: brandForm.logoUrl.trim(),
                    coverUrl: brandForm.coverUrl.trim() || null,
                    isFeatured: brandForm.isFeatured,
                    isActive: brandForm.isActive,
                    sortOrder: Number(brandForm.sortOrder) || 0,
                  }
                  try {
                    if (editingBrandId) {
                      await brandsApi.update(editingBrandId, payload)
                      setBrandMsg('Đã cập nhật thương hiệu.')
                    } else {
                      await brandsApi.create(payload)
                      setBrandMsg('Đã thêm thương hiệu.')
                    }
                    setBrandForm(emptyBrandForm())
                    setEditingBrandId(null)
                    await loadAll()
                  } catch (err) {
                    setError(err instanceof ApiError ? err.message : 'Lưu thương hiệu thất bại')
                  } finally {
                    setBusy(false)
                  }
                }}
              >
                <div className="cms-job-form__grid">
                  <label className="cms-field">
                    Tên thương hiệu *
                    <input
                      required
                      value={brandForm.name}
                      onChange={(e) => setBrandForm((f) => ({ ...f, name: e.target.value }))}
                    />
                  </label>
                  <label className="cms-field">
                    Ngành nghề *
                    <select
                      value={brandForm.industry}
                      onChange={(e) => setBrandForm((f) => ({ ...f, industry: e.target.value }))}
                    >
                      {BRAND_INDUSTRIES.map((ind) => (
                        <option key={ind} value={ind}>
                          {ind}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="cms-field">
                    Số việc làm hiển thị
                    <input
                      value={brandForm.jobsCount}
                      onChange={(e) => setBrandForm((f) => ({ ...f, jobsCount: e.target.value }))}
                    />
                  </label>
                  <label className="cms-field">
                    Thứ tự
                    <input
                      value={brandForm.sortOrder}
                      onChange={(e) => setBrandForm((f) => ({ ...f, sortOrder: e.target.value }))}
                    />
                  </label>
                  <label className="cms-field">
                    Logo URL *
                    <input
                      required
                      value={brandForm.logoUrl}
                      onChange={(e) => setBrandForm((f) => ({ ...f, logoUrl: e.target.value }))}
                    />
                  </label>
                  <label className="cms-field">
                    Cover URL (featured)
                    <input
                      value={brandForm.coverUrl}
                      onChange={(e) => setBrandForm((f) => ({ ...f, coverUrl: e.target.value }))}
                      placeholder="https://..."
                    />
                  </label>
                </div>
                <div className="cms-actions" style={{ gap: 16 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={brandForm.isFeatured}
                      onChange={(e) => setBrandForm((f) => ({ ...f, isFeatured: e.target.checked }))}
                    />
                    Featured (ô lớn theo ngành)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={brandForm.isActive}
                      onChange={(e) => setBrandForm((f) => ({ ...f, isActive: e.target.checked }))}
                    />
                    Đang hiện trên trang chủ
                  </label>
                </div>
                <div className="cms-actions">
                  <button type="submit" className="cms-btn cms-btn--primary" disabled={busy}>
                    {busy ? 'Đang lưu...' : editingBrandId ? 'Cập nhật' : 'Thêm mới'}
                  </button>
                  {editingBrandId && (
                    <button
                      type="button"
                      className="cms-btn"
                      onClick={() => {
                        setEditingBrandId(null)
                        setBrandForm(emptyBrandForm())
                        setBrandMsg('')
                      }}
                    >
                      Huỷ sửa
                    </button>
                  )}
                </div>
              </form>

              <div className="cms-actions" style={{ marginTop: 24, marginBottom: 12 }}>
                <strong>Lọc ngành:</strong>
                {['Tất cả', ...BRAND_INDUSTRIES].map((ind) => (
                  <button
                    key={ind}
                    type="button"
                    className={`cms-btn${brandFilter === ind ? ' cms-btn--primary' : ''}`}
                    onClick={() => setBrandFilter(ind)}
                  >
                    {ind}
                  </button>
                ))}
              </div>

              <h2>
                Danh sách (
                {
                  brands.filter((b) => brandFilter === 'Tất cả' || b.industry === brandFilter)
                    .length
                }
                )
              </h2>
              <table className="cms-table">
                <thead>
                  <tr>
                    <th>Thương hiệu</th>
                    <th>Ngành</th>
                    <th>Jobs</th>
                    <th>Featured</th>
                    <th>TT</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {brands
                    .filter((b) => brandFilter === 'Tất cả' || b.industry === brandFilter)
                    .map((b) => (
                      <tr key={b.id}>
                        <td>
                          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                            <img
                              src={b.logoUrl}
                              alt=""
                              width={36}
                              height={36}
                              style={{ borderRadius: 8, objectFit: 'cover' }}
                            />
                            <div>
                              <strong>{b.name}</strong>
                              <div className="cms-cell-sub">
                                {b.isActive ? 'Đang hiện' : 'Đã ẩn'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>{b.industry}</td>
                        <td>{b.jobsCount}</td>
                        <td>{b.isFeatured ? 'Có' : '—'}</td>
                        <td>
                          <span className="cms-badge">{b.isActive ? 'Active' : 'Hidden'}</span>
                        </td>
                        <td>
                          <div className="cms-actions">
                            <button
                              type="button"
                              className="cms-btn cms-btn--primary"
                              disabled={busy}
                              onClick={() => {
                                setEditingBrandId(b.id)
                                setBrandForm({
                                  name: b.name,
                                  industry: b.industry,
                                  jobsCount: String(b.jobsCount),
                                  logoUrl: b.logoUrl,
                                  coverUrl: b.coverUrl ?? '',
                                  isFeatured: b.isFeatured,
                                  isActive: b.isActive,
                                  sortOrder: String(b.sortOrder),
                                })
                                setBrandMsg('')
                                window.scrollTo({ top: 0, behavior: 'smooth' })
                              }}
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              className="cms-btn"
                              disabled={busy}
                              onClick={async () => {
                                setBusy(true)
                                try {
                                  await brandsApi.update(b.id, { isActive: !b.isActive })
                                  await loadAll()
                                } catch (err) {
                                  setError(err instanceof ApiError ? err.message : 'Cập nhật thất bại')
                                } finally {
                                  setBusy(false)
                                }
                              }}
                            >
                              {b.isActive ? 'Ẩn' : 'Hiện'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'dashboard' && dash && (
            <>
              <div className="cms-stats">
                <div className="cms-stat">
                  <strong>{dash.pendingKyc}</strong>
                  <span>KYC chờ duyệt</span>
                </div>
                <div className="cms-stat">
                  <strong>{dash.pendingJobs}</strong>
                  <span>Tin chờ duyệt</span>
                </div>
                <div className="cms-stat">
                  <strong>{dash.pendingRevisions}</strong>
                  <span>Revision chờ duyệt</span>
                </div>
                <div className="cms-stat">
                  <strong>{dash.pendingOrders}</strong>
                  <span>Order chờ kích hoạt</span>
                </div>
                <div className="cms-stat">
                  <strong>{dash.applications}</strong>
                  <span>Tổng hồ sơ ứng tuyển</span>
                </div>
                <div className="cms-stat">
                  <strong>{dash.consultNew ?? 0}</strong>
                  <span>Tư vấn mới</span>
                </div>
              </div>
              <div className="cms-panel">
                <h2>Ghi chú vận hành</h2>
                <p className="cms-empty">
                  Maker-checker payment SOP vẫn OPEN (IR-020). Demo cho phép 1 CMS account kích hoạt
                  order; production cần tách quyền.
                </p>
              </div>
            </>
          )}

          {tab === 'kyc' && (
            <div className="cms-panel">
              <h2>Hồ sơ KYC doanh nghiệp ({kycRows.length})</h2>
              <p className="cms-empty" style={{ marginBottom: 12 }}>
                Badge <strong>Đã duyệt</strong> = không còn nút Duyệt (đúng quy trình). Hồ sơ{' '}
                <strong>Chờ duyệt</strong> mới hiện nút thao tác. Bấm “Làm mới” nếu vừa tạo DN.
              </p>
              {kycRows.length === 0 ? (
                <p className="cms-empty">Không có hồ sơ KYC.</p>
              ) : (
                <table className="cms-table">
                  <thead>
                    <tr>
                      <th>Doanh nghiệp</th>
                      <th>MST / Đại diện</th>
                      <th>SĐT chủ DN</th>
                      <th>Trạng thái KYC</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...kycRows]
                      .sort((a, b) => {
                        const rank = (s: string) =>
                          s === 'Submitted' || s === 'InReview' || s === 'NeedMoreInfo' ? 0 : 1
                        return rank(a.reviewStatus) - rank(b.reviewStatus)
                      })
                      .map((row) => {
                        const pending = ['Submitted', 'InReview', 'NeedMoreInfo', 'Draft'].includes(
                          row.reviewStatus,
                        )
                        const statusLabel =
                          row.reviewStatus === 'Approved'
                            ? 'Đã duyệt'
                            : row.reviewStatus === 'Rejected'
                              ? 'Từ chối'
                              : row.reviewStatus === 'NeedMoreInfo'
                                ? 'Cần bổ sung'
                                : row.reviewStatus === 'Submitted' || row.reviewStatus === 'InReview'
                                  ? 'Chờ duyệt'
                                  : row.reviewStatus === 'Draft'
                                    ? 'Nháp'
                                    : row.reviewStatus
                        return (
                          <tr key={row.id}>
                            <td>
                              <strong>{row.employer.brandName ?? row.employer.legalName}</strong>
                              <div>{row.employer.legalName}</div>
                              <small style={{ color: '#5b6b7c' }}>
                                Verify DN: {row.employer.verificationStatus}
                                {row.reviewNote ? ` · ${row.reviewNote}` : ''}
                              </small>
                            </td>
                            <td>
                              <div>MST: {row.employer.taxCode || '—'}</div>
                              <div>Đại diện: {row.employer.representative || '—'}</div>
                            </td>
                            <td>
                              <div>{row.employer.ownerPhone || '—'}</div>
                              <div className="cms-cell-sub">
                                {row.employer.ownerEmail || '—'}
                              </div>
                            </td>
                            <td>
                              <span
                                className="cms-badge"
                                style={
                                  pending
                                    ? { background: '#fff7ed', color: '#c2410c' }
                                    : row.reviewStatus === 'Approved'
                                      ? undefined
                                      : { background: '#fef2f2', color: '#b91c1c' }
                                }
                              >
                                {statusLabel}
                              </span>
                            </td>
                            <td>
                              {pending ? (
                                <div className="cms-actions">
                                  <button
                                    type="button"
                                    className="cms-btn cms-btn--primary"
                                    disabled={busy}
                                    onClick={async () => {
                                      setBusy(true)
                                      try {
                                        await adminApi.kycDecision(
                                          row.id,
                                          'Approved',
                                          note || 'CMS duyệt',
                                        )
                                        await loadAll()
                                      } catch (err) {
                                        setError(
                                          err instanceof ApiError ? err.message : 'KYC fail',
                                        )
                                      } finally {
                                        setBusy(false)
                                      }
                                    }}
                                  >
                                    Duyệt
                                  </button>
                                  <button
                                    type="button"
                                    className="cms-btn cms-btn--warn"
                                    disabled={busy}
                                    onClick={async () => {
                                      setBusy(true)
                                      try {
                                        await adminApi.kycDecision(
                                          row.id,
                                          'NeedMoreInfo',
                                          note || 'Bổ sung hồ sơ',
                                        )
                                        await loadAll()
                                      } catch (err) {
                                        setError(
                                          err instanceof ApiError ? err.message : 'KYC fail',
                                        )
                                      } finally {
                                        setBusy(false)
                                      }
                                    }}
                                  >
                                    Bổ sung
                                  </button>
                                  <button
                                    type="button"
                                    className="cms-btn cms-btn--danger"
                                    disabled={busy}
                                    onClick={async () => {
                                      setBusy(true)
                                      try {
                                        await adminApi.kycDecision(
                                          row.id,
                                          'Rejected',
                                          note || 'Từ chối',
                                        )
                                        await loadAll()
                                      } catch (err) {
                                        setError(
                                          err instanceof ApiError ? err.message : 'KYC fail',
                                        )
                                      } finally {
                                        setBusy(false)
                                      }
                                    }}
                                  >
                                    Từ chối
                                  </button>
                                </div>
                              ) : (
                                <span className="cms-empty">Không cần duyệt lại</span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {tab === 'jobs' && (
            <div className="cms-panel">
              <h2>Tất cả tin đã đăng ({allJobs.length})</h2>
              <p className="cms-empty" style={{ marginBottom: 12 }}>
                Danh sách tin trên hệ thống (Published / Pending / Draft…).
              </p>
              {allJobs.length === 0 ? (
                <p className="cms-empty">Chưa có tin nào.</p>
              ) : (
                <table className="cms-table">
                  <thead>
                    <tr>
                      <th>Tiêu đề</th>
                      <th>Doanh nghiệp</th>
                      <th>Thành phố</th>
                      <th>Trạng thái</th>
                      <th>Cập nhật</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allJobs.map((job) => (
                      <tr key={job.id}>
                        <td>
                          <strong>{job.title}</strong>
                        </td>
                        <td>{job.employer.brandName ?? job.employer.legalName}</td>
                        <td>{job.city ?? '—'}</td>
                        <td>
                          <span className="cms-badge">
                            {job.postingStatus === 'Published'
                              ? 'Đã đăng'
                              : job.postingStatus === 'PendingReview'
                                ? 'Chờ duyệt'
                                : job.postingStatus === 'Draft'
                                  ? 'Nháp'
                                  : job.postingStatus}
                          </span>
                        </td>
                        <td>{new Date(job.updatedAt).toLocaleString('vi-VN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <h2 style={{ marginTop: 28 }}>Tin mới chờ duyệt</h2>
              <p className="cms-empty" style={{ marginBottom: 12 }}>
                Tin NTD vừa tạo, chưa từng đăng công khai. Bấm <strong>Duyệt đăng</strong> một lần là
                publish (kèm revision #1) — không cần duyệt revision riêng.
              </p>
              {!moderation?.pendingJobs.length ? (
                <p className="cms-empty">Không có tin mới chờ duyệt.</p>
              ) : (
                <table className="cms-table">
                  <thead>
                    <tr>
                      <th>Tin</th>
                      <th>DN</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {moderation.pendingJobs.map((job) => (
                      <tr key={job.id}>
                        <td>
                          <strong>{job.revisions[0]?.title ?? job.id}</strong>
                        </td>
                        <td>{job.employer.brandName ?? job.employer.legalName}</td>
                        <td>
                          <div className="cms-actions">
                            <button
                              type="button"
                              className="cms-btn cms-btn--primary"
                              disabled={busy}
                              onClick={async () => {
                                setBusy(true)
                                try {
                                  await adminApi.decideJob(job.id, 'Approved', note || 'Publish')
                                  await loadAll()
                                } catch (err) {
                                  setError(err instanceof ApiError ? err.message : 'Moderation fail')
                                } finally {
                                  setBusy(false)
                                }
                              }}
                            >
                              Duyệt đăng
                            </button>
                            <button
                              type="button"
                              className="cms-btn cms-btn--danger"
                              disabled={busy}
                              onClick={async () => {
                                setBusy(true)
                                try {
                                  await adminApi.decideJob(job.id, 'Rejected', note || 'Reject')
                                  await loadAll()
                                } catch (err) {
                                  setError(err instanceof ApiError ? err.message : 'Moderation fail')
                                } finally {
                                  setBusy(false)
                                }
                              }}
                            >
                              Từ chối
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <h2 style={{ marginTop: 24 }}>Bản sửa (revision) chờ duyệt</h2>
              <p className="cms-empty" style={{ marginBottom: 12 }}>
                Chỉ hiện khi NTD sửa tin <strong>đã publish</strong>. Khác với “tin mới” ở trên — tránh
                trùng cùng một bài đăng.
              </p>
              {!moderation?.pendingRevisions.length ? (
                <p className="cms-empty">Không có bản sửa nào chờ duyệt.</p>
              ) : (
                <table className="cms-table">
                  <thead>
                    <tr>
                      <th>Revision</th>
                      <th>DN</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {moderation.pendingRevisions.map((rev) => (
                      <tr key={rev.id}>
                        <td>
                          <strong>
                            #{rev.revisionNumber} {rev.title}
                          </strong>
                        </td>
                        <td>{rev.job.employer.brandName ?? rev.job.employer.legalName}</td>
                        <td>
                          <div className="cms-actions">
                            <button
                              type="button"
                              className="cms-btn cms-btn--primary"
                              disabled={busy}
                              onClick={async () => {
                                setBusy(true)
                                try {
                                  await adminApi.decideRevision(rev.id, 'Approved', note || 'Approve revision')
                                  await loadAll()
                                } catch (err) {
                                  setError(err instanceof ApiError ? err.message : 'Revision fail')
                                } finally {
                                  setBusy(false)
                                }
                              }}
                            >
                              Duyệt revision
                            </button>
                            <button
                              type="button"
                              className="cms-btn cms-btn--danger"
                              disabled={busy}
                              onClick={async () => {
                                setBusy(true)
                                try {
                                  await adminApi.decideRevision(rev.id, 'Rejected', note || 'Reject revision')
                                  await loadAll()
                                } catch (err) {
                                  setError(err instanceof ApiError ? err.message : 'Revision fail')
                                } finally {
                                  setBusy(false)
                                }
                              }}
                            >
                              Từ chối
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {tab === 'consult' && (
            <div className="cms-panel">
              <div className="cms-actions" style={{ marginBottom: 12 }}>
                <strong>Lọc:</strong>
                {['Tất cả', 'New', 'Contacted', 'Closed'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`cms-btn${consultFilter === s ? ' cms-btn--primary' : ''}`}
                    onClick={() => setConsultFilter(s)}
                  >
                    {s === 'New' ? 'Mới' : s === 'Contacted' ? 'Đã liên hệ' : s === 'Closed' ? 'Đóng' : s}
                  </button>
                ))}
              </div>
              <h2>
                Yêu cầu tư vấn (
                {
                  consultRows.filter((r) => consultFilter === 'Tất cả' || r.status === consultFilter)
                    .length
                }
                )
              </h2>
              {consultRows.length === 0 ? (
                <p className="cms-empty">Chưa có yêu cầu tư vấn.</p>
              ) : (
                <table className="cms-table">
                  <thead>
                    <tr>
                      <th>Người gửi</th>
                      <th>Liên hệ</th>
                      <th>Nhu cầu</th>
                      <th>Thời gian</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {consultRows
                      .filter((r) => consultFilter === 'Tất cả' || r.status === consultFilter)
                      .map((row) => (
                        <tr key={row.id}>
                          <td>
                            <strong>{row.fullName}</strong>
                            <div className="cms-cell-sub">
                              Acc: {row.account.phone} · {row.account.accountType}
                            </div>
                          </td>
                          <td>
                            <div>{row.phone}</div>
                            <div className="cms-cell-sub">{row.email}</div>
                            <div className="cms-cell-sub">{row.city}</div>
                          </td>
                          <td>{row.need}</td>
                          <td>{new Date(row.createdAt).toLocaleString('vi-VN')}</td>
                          <td>
                            <span className="cms-badge">
                              {row.status === 'New'
                                ? 'Mới'
                                : row.status === 'Contacted'
                                  ? 'Đã liên hệ'
                                  : 'Đóng'}
                            </span>
                            {row.note ? <div className="cms-cell-sub">{row.note}</div> : null}
                          </td>
                          <td>
                            <div className="cms-actions">
                              {row.status !== 'Contacted' && (
                                <button
                                  type="button"
                                  className="cms-btn cms-btn--primary"
                                  disabled={busy}
                                  onClick={async () => {
                                    setBusy(true)
                                    try {
                                      await adminApi.consultUpdate(row.id, {
                                        status: 'Contacted',
                                        note: 'Đã liên hệ',
                                      })
                                      await loadAll()
                                    } catch (err) {
                                      setError(
                                        err instanceof ApiError ? err.message : 'Cập nhật thất bại',
                                      )
                                    } finally {
                                      setBusy(false)
                                    }
                                  }}
                                >
                                  Đã liên hệ
                                </button>
                              )}
                              {row.status !== 'Closed' && (
                                <button
                                  type="button"
                                  className="cms-btn"
                                  disabled={busy}
                                  onClick={async () => {
                                    setBusy(true)
                                    try {
                                      await adminApi.consultUpdate(row.id, { status: 'Closed' })
                                      await loadAll()
                                    } catch (err) {
                                      setError(
                                        err instanceof ApiError ? err.message : 'Cập nhật thất bại',
                                      )
                                    } finally {
                                      setBusy(false)
                                    }
                                  }}
                                >
                                  Đóng
                                </button>
                              )}
                              <a
                                className="cms-btn"
                                href={`tel:${row.phone.replace(/\s/g, '')}`}
                              >
                                Gọi
                              </a>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {tab === 'orders' && (
            <div className="cms-panel">
              <h2>Orders</h2>
              <label className="cms-field" style={{ maxWidth: 420 }}>
                Ghi chú kích hoạt (optional)
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="CMS activate note" />
              </label>
              {orders.length === 0 ? (
                <p className="cms-empty">Chưa có order.</p>
              ) : (
                <table className="cms-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Gói</th>
                      <th>Số tiền</th>
                      <th>Status</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td>
                          <strong>{order.employer.brandName ?? order.employer.legalName}</strong>
                          <div>{order.id.slice(0, 10)}…</div>
                        </td>
                        <td>{order.plan.planName}</td>
                        <td>{order.amount.toLocaleString('vi-VN')}đ</td>
                        <td>
                          <span className="cms-badge">{order.status}</span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="cms-btn cms-btn--primary"
                            disabled={busy || order.status === 'Activated'}
                            onClick={async () => {
                              setBusy(true)
                              try {
                                await adminApi.activateOrder(order.id, note || 'Manual activate')
                                await loadAll()
                              } catch (err) {
                                setError(err instanceof ApiError ? err.message : 'Activate fail')
                              } finally {
                                setBusy(false)
                              }
                            }}
                          >
                            Kích hoạt gói
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
