import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Briefcase,
  Building2,
  CheckCircle2,
  Heart,
  MapPin,
  Wallet,
} from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import FloatingBar from '../components/FloatingBar'
import {
  ApiError,
  applicationsApi,
  cvsApi,
  formatSalary,
  jobsApi,
  type ApiJob,
  type CvDocument,
} from '../lib/api'
import { useAuth } from '../lib/auth'
import type { AuthMode } from '../components/AuthModal'

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

function employmentLabel(type: string) {
  if (type === 'FullTime') return 'Toàn thời gian'
  if (type === 'PartTime') return 'Bán thời gian'
  if (type === 'Contract') return 'Hợp đồng'
  if (type === 'Internship') return 'Thực tập'
  return type
}

function blockText(text: string) {
  const trimmed = text.trim()
  if (!trimmed) return null
  return trimmed.split(/\n+/).map((line) => line.trim()).filter(Boolean)
}

export default function JobDetailPage({ onOpenAuth }: Props) {
  const { jobId = '' } = useParams()
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()
  const [job, setJob] = useState<ApiJob | null>(null)
  const [cvs, setCvs] = useState<CvDocument[]>([])
  const [cvId, setCvId] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const readyCvs = useMemo(() => cvs.filter((c) => c.draftStatus === 'Ready'), [cvs])

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      if (!jobId) return
      setLoading(true)
      setError('')
      setSuccess('')
      try {
        const data = await jobsApi.detail(jobId)
        if (cancelled) return
        setJob(data)
        document.title = `${data.title} | TopCV`
      } catch (err) {
        if (cancelled) return
        setJob(null)
        setError(err instanceof ApiError ? err.message : 'Không tải được tin tuyển dụng')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
      document.title = 'TopCV - CV xịn việc làm chất - Tạo CV & Tìm việc miễn phí'
    }
  }, [jobId])

  useEffect(() => {
    if (authLoading || !user || user.accountType !== 'Candidate') {
      setSaved(false)
      return
    }
    void cvsApi
      .mine()
      .then((list) => {
        setCvs(list)
        const firstReady = list.find((c) => c.draftStatus === 'Ready')
        if (firstReady) setCvId(firstReady.id)
      })
      .catch(() => setCvs([]))

    if (!jobId) return
    void cvsApi
      .savedJobs()
      .then((data) => setSaved(data.items.some((i) => i.jobId === jobId)))
      .catch(() => setSaved(false))
  }, [authLoading, user?.id, user?.accountType, jobId])

  const toggleSave = async () => {
    if (!job) return
    if (!user) {
      onOpenAuth('login')
      return
    }
    if (user.accountType !== 'Candidate') {
      setError('Chỉ tài khoản ứng viên mới lưu việc được.')
      return
    }
    setSaving(true)
    setError('')
    try {
      if (saved) {
        await cvsApi.unsaveJob(job.id)
        setSaved(false)
      } else {
        await cvsApi.saveJob(job.id)
        setSaved(true)
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không lưu được việc làm')
    } finally {
      setSaving(false)
    }
  }

  const onApply = async () => {
    setError('')
    setSuccess('')
    if (!user) {
      onOpenAuth('login')
      return
    }
    if (user.accountType !== 'Candidate') {
      setError('Chỉ tài khoản ứng viên mới ứng tuyển được.')
      return
    }
    if (!job) return
    if (!cvId) {
      setError('Chọn CV đã xuất bản để ứng tuyển, hoặc tạo CV mới.')
      return
    }
    setBusy(true)
    try {
      const result = await applicationsApi.apply({ jobId: job.id, cvId })
      setSuccess(`Nộp hồ sơ thành công. Mã xác nhận: ${result.confirmationCode}`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ứng tuyển thất bại')
    } finally {
      setBusy(false)
    }
  }

  const descLines = blockText(job?.description ?? '')
  const reqLines = blockText(job?.requirements ?? '')
  const benefitLines = blockText(job?.benefits ?? '')

  return (
    <>
      <Header onOpenAuth={onOpenAuth} />
      <main className="job-detail-page">
        <div className="container">
          <nav className="cv-breadcrumb">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <Link to="/viec-lam">Việc làm</Link>
            <span>/</span>
            <span>{job?.title ?? 'Chi tiết tin'}</span>
          </nav>

          {loading ? (
            <div className="empty-state">
              <p>Đang tải tin tuyển dụng...</p>
            </div>
          ) : !job ? (
            <div className="empty-state">
              <Briefcase size={40} />
              <p>{error || 'Tin không còn khả dụng hoặc đã bị ẩn.'}</p>
              <button type="button" className="btn btn--primary" onClick={() => navigate('/')}>
                <ArrowLeft size={16} /> Về trang chủ
              </button>
            </div>
          ) : (
            <div className="job-detail">
              <section className="job-detail__main">
                <div className="job-detail__head">
                  <img
                    className="job-detail__logo"
                    src={
                      job.employer.logoUrl ??
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(job.employer.name.slice(0, 2))}&background=00B14F&color=fff&bold=true`
                    }
                    alt={job.employer.name}
                  />
                  <div>
                    <h1>{job.title}</h1>
                    <div className="job-detail__company">
                      <Building2 size={16} />
                      {job.employer.name}
                      {job.employer.verificationStatus === 'Verified' ? (
                        <span className="job-detail__verified">Đã xác thực</span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="job-detail__meta">
                  <span>
                    <Wallet size={16} />
                    {formatSalary(job.salaryMin, job.salaryMax)}
                  </span>
                  <span>
                    <MapPin size={16} />
                    {job.city ?? job.locationLabel ?? 'Việt Nam'}
                  </span>
                  <span>
                    <Briefcase size={16} />
                    {employmentLabel(job.employmentType)}
                  </span>
                </div>

                {job.category || job.experienceLevel ? (
                  <div className="job-detail__tags">
                    {job.category ? <span className="job-card__tag">{job.category}</span> : null}
                    {job.experienceLevel ? (
                      <span className="job-card__tag">{job.experienceLevel}</span>
                    ) : null}
                  </div>
                ) : null}

                <article className="job-detail__section">
                  <h2>Mô tả công việc</h2>
                  {descLines ? (
                    <div className="job-detail__prose">
                      {descLines.map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                    </div>
                  ) : (
                    <p className="job-detail__muted">Chưa có mô tả chi tiết.</p>
                  )}
                </article>

                <article className="job-detail__section">
                  <h2>Yêu cầu ứng viên</h2>
                  {reqLines ? (
                    <ul className="job-detail__list">
                      {reqLines.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="job-detail__muted">Chưa cập nhật yêu cầu.</p>
                  )}
                </article>

                <article className="job-detail__section">
                  <h2>Quyền lợi</h2>
                  {benefitLines ? (
                    <ul className="job-detail__list">
                      {benefitLines.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="job-detail__muted">Chưa cập nhật quyền lợi.</p>
                  )}
                </article>
              </section>

              <aside className="job-detail__aside">
                <div className="job-detail__apply">
                  <h2>Ứng tuyển ngay</h2>
                  <p className="job-detail__muted">
                    Chọn CV đã xuất bản và nộp hồ sơ trực tiếp tới nhà tuyển dụng.
                  </p>

                  <button
                    type="button"
                    className={`btn job-detail__save${saved ? ' is-saved' : ''}`}
                    onClick={() => void toggleSave()}
                    disabled={saving}
                    aria-pressed={saved}
                  >
                    <Heart size={16} fill={saved ? 'currentColor' : 'none'} />
                    {saving ? 'Đang lưu...' : saved ? 'Đã lưu việc làm' : 'Lưu việc làm'}
                  </button>

                  {!user ? (
                    <button
                      type="button"
                      className="btn btn--primary"
                      style={{ width: '100%' }}
                      onClick={() => onOpenAuth('login')}
                    >
                      Đăng nhập để ứng tuyển
                    </button>
                  ) : user.accountType !== 'Candidate' ? (
                    <p className="job-detail__muted">
                      Tài khoản hiện tại không phải ứng viên. Đăng nhập bằng tài khoản ứng viên để
                      nộp hồ sơ.
                    </p>
                  ) : readyCvs.length === 0 ? (
                    <div className="job-detail__cv-empty">
                      <p>Bạn chưa có CV đã xuất bản.</p>
                      <Link to="/mau-cv" className="btn btn--primary" style={{ width: '100%' }}>
                        Tạo CV ngay
                      </Link>
                      <Link to="/cv-cua-toi" className="btn btn--outline" style={{ width: '100%' }}>
                        Quản lý CV của tôi
                      </Link>
                    </div>
                  ) : (
                    <>
                      <label className="job-detail__field">
                        Chọn CV ứng tuyển
                        <select value={cvId} onChange={(e) => setCvId(e.target.value)}>
                          {readyCvs.map((cv) => (
                            <option key={cv.id} value={cv.id}>
                              {cv.title}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="button"
                        className="btn btn--primary"
                        style={{ width: '100%' }}
                        disabled={busy || Boolean(success)}
                        onClick={() => void onApply()}
                      >
                        {busy ? 'Đang nộp...' : success ? 'Đã nộp hồ sơ' : 'Ứng tuyển ngay'}
                      </button>
                      <Link to="/cv-cua-toi" className="job-detail__aside-link">
                        Xem / chỉnh sửa CV
                      </Link>
                    </>
                  )}

                  {error ? <p className="job-detail__error">{error}</p> : null}
                  {success ? (
                    <p className="job-detail__success">
                      <CheckCircle2 size={16} /> {success}
                    </p>
                  ) : null}
                </div>
              </aside>
            </div>
          )}
        </div>
      </main>
      <Footer />
      <FloatingBar onOpenAuth={onOpenAuth} />
    </>
  )
}
