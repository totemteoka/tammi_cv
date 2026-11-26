import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase, FileText, RefreshCw, UserRound } from 'lucide-react'
import { ApiError, applicationsApi, candidatesApi, cvsApi } from '../lib/api'
import { useAuth } from '../lib/auth'

export default function CandidateWorkbench() {
  const { user } = useAuth()
  const [summary, setSummary] = useState<{
    displayName: string | null
    headline: string | null
    age: number | null
    currentCity: string | null
    industries: string[]
  } | null>(null)
  const [cvs, setCvs] = useState<Array<{ id: string; title: string; draftStatus: string; updatedAt: string }>>([])
  const [apps, setApps] = useState<
    Array<{
      id: string
      confirmationCode: string
      canonicalStatus: string
      submittedAt: string
      job: {
        id: string
        currentPublishedRevision: { title: string } | null
        employer: { brandName: string | null; legalName: string }
      }
    }>
  >([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    if (!user || user.accountType !== 'Candidate') return
    setLoading(true)
    setError('')
    try {
      const [profileData, cvData, appData] = await Promise.all([
        candidatesApi.me(),
        cvsApi.mine(),
        applicationsApi.mine(),
      ])
      setSummary({
        displayName: profileData.displayName,
        headline: profileData.headline,
        age: profileData.age,
        currentCity: profileData.currentCity,
        industries: profileData.preferredIndustries,
      })
      setCvs(cvData)
      setApps(appData)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không tải được dữ liệu ứng viên')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [user?.id, user?.accountType])

  if (!user || user.accountType !== 'Candidate') return null

  return (
    <section className="section section--white" id="ho-so-cua-toi">
      <div className="container">
        <div className="section__header">
          <h2 className="section__title">Hồ sơ của tôi</h2>
          <button type="button" className="section__link" onClick={() => void load()} disabled={loading}>
            <RefreshCw size={14} /> {loading ? 'Đang tải...' : 'Làm mới'}
          </button>
        </div>

        {error && (
          <p className="jobs-hint" style={{ color: '#c0392b' }}>
            {error}
          </p>
        )}

        <div className="workbench-grid workbench-grid--profile">
          <div className="workbench-card workbench-card--equal">
            <div className="workbench-card__head">
              <UserRound size={18} /> Hồ sơ cá nhân
            </div>
            <div className="workbench-card__body">
              {summary ? (
                <ul className="workbench-list">
                  <li>
                    <strong>{summary.displayName || 'Chưa có tên'}</strong>
                    <span>{summary.headline || 'Chưa có headline'}</span>
                    <small>
                      {[summary.age != null ? `${summary.age} tuổi` : null, summary.currentCity]
                        .filter(Boolean)
                        .join(' · ') || 'Chưa có ngày sinh / thành phố'}
                    </small>
                    {summary.industries.length > 0 && (
                      <small>Ngành: {summary.industries.join(', ')}</small>
                    )}
                  </li>
                </ul>
              ) : (
                <p className="workbench-empty">Chưa có hồ sơ.</p>
              )}
            </div>
            <Link to="/ho-so" className="profile-save-btn workbench-card__cta">
              Cập nhật hồ sơ
            </Link>
          </div>

          <div className="workbench-card workbench-card--equal">
            <div className="workbench-card__head">
              <FileText size={18} />{' '}
              <Link to="/cv-cua-toi" style={{ color: 'inherit', textDecoration: 'none' }}>
                CV của tôi
              </Link>
            </div>
            <div className="workbench-card__body">
              {cvs.length === 0 ? (
                <p className="workbench-empty">Chưa có CV.</p>
              ) : (
                <ul className="workbench-list">
                  {cvs.slice(0, 2).map((cv) => {
                    const isDraft = cv.draftStatus === 'Draft'
                    const statusText =
                      cv.draftStatus === 'Ready'
                        ? 'Đã xuất bản'
                        : isDraft
                          ? 'Bản nháp'
                          : cv.draftStatus
                    return (
                      <li key={cv.id} className="workbench-cv-item">
                        <strong>{cv.title}</strong>
                        <span>{statusText}</span>
                        <small>
                          Cập nhật {new Date(cv.updatedAt).toLocaleString('vi-VN')}
                        </small>
                        <Link to={`/cv/${cv.id}`} className="workbench-cv-link">
                          {isDraft ? 'Tiếp tục / Xuất bản' : 'Chỉnh sửa CV'}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
            <Link to="/mau-cv" className="profile-save-btn workbench-card__cta">
              {cvs.length === 0 ? 'Tạo CV ngay' : 'Tạo thêm CV'}
            </Link>
          </div>

          <div className="workbench-card workbench-card--equal">
            <div className="workbench-card__head">
              <Briefcase size={18} />{' '}
              <Link to="/viec-da-ung-tuyen" style={{ color: 'inherit', textDecoration: 'none' }}>
                Việc đã ứng tuyển
              </Link>
            </div>
            <div className="workbench-card__body">
              {apps.length === 0 ? (
                <p className="workbench-empty">Chưa nộp hồ sơ nào.</p>
              ) : (
                <ul className="workbench-list">
                  {apps.slice(0, 2).map((app) => (
                    <li key={app.id}>
                      <strong>
                        <Link
                          to={`/viec-lam/${app.job.id}`}
                          style={{ color: 'inherit', textDecoration: 'none' }}
                        >
                          {app.job.currentPublishedRevision?.title ?? 'Tin tuyển dụng'}
                        </Link>
                      </strong>
                      <span>
                        {app.canonicalStatus} · {app.confirmationCode}
                      </span>
                      <small>
                        {app.job.employer.brandName ?? app.job.employer.legalName} ·{' '}
                        {new Date(app.submittedAt).toLocaleDateString('vi-VN')}
                      </small>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Link to="/viec-da-ung-tuyen" className="profile-save-btn workbench-card__cta">
              {apps.length === 0 ? 'Xem khu vực ứng tuyển' : `Xem tất cả (${apps.length})`}
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
