import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Briefcase, Inbox, RefreshCw } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import FloatingBar from '../components/FloatingBar'
import { ApiError, applicationsApi } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { AuthMode } from '../components/AuthModal'

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

type AppRow = Awaited<ReturnType<typeof applicationsApi.mine>>[number]

function statusLabel(status: string) {
  const map: Record<string, string> = {
    Submitted: 'Đã nộp',
    Viewed: 'NTD đã xem',
    Screening: 'Đang sàng lọc',
    Interview: 'Phỏng vấn',
    Offer: 'Có offer',
    Hired: 'Đã nhận việc',
    Rejected: 'Không phù hợp',
  }
  return map[status] ?? status
}

function jobStatusNote(job: AppRow['job']) {
  if (job.postingStatus === 'Closed') return 'Tin đã đóng'
  if (job.postingStatus === 'Paused') return 'Tin tạm dừng'
  if (job.expiresAt && new Date(job.expiresAt) < new Date()) return 'Tin hết hạn'
  if (job.postingStatus !== 'Published') return job.postingStatus
  return 'Đang tuyển'
}

export default function MyApplicationsPage({ onOpenAuth }: Props) {
  const { user, loading: authLoading } = useAuth()
  const [items, setItems] = useState<AppRow[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all')

  const load = async () => {
    if (!user || user.accountType !== 'Candidate') return
    setLoading(true)
    setError('')
    try {
      setItems(await applicationsApi.mine())
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không tải được danh sách ứng tuyển')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    document.title = 'Việc đã ứng tuyển | TopCV'
    return () => {
      document.title = 'TopCV - CV xịn việc làm chất - Tạo CV & Tìm việc miễn phí'
    }
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      onOpenAuth('login')
      return
    }
    if (user.accountType === 'Candidate') void load()
  }, [authLoading, user?.id, user?.accountType])

  const filtered = useMemo(() => {
    if (filter === 'active') {
      return items.filter((a) =>
        ['Submitted', 'Viewed', 'Screening', 'Interview', 'Offer'].includes(a.canonicalStatus),
      )
    }
    if (filter === 'done') {
      return items.filter((a) => ['Hired', 'Rejected'].includes(a.canonicalStatus))
    }
    return items
  }, [items, filter])

  return (
    <>
      <Header onOpenAuth={onOpenAuth} />
      <main className="jobs-list-page">
        <div className="container">
          <nav className="cv-breadcrumb">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <span>Việc đã ứng tuyển</span>
          </nav>

          <div className="jobs-list-head">
            <div>
              <h1>Việc đã ứng tuyển</h1>
              <p>
                {loading
                  ? 'Đang tải...'
                  : error
                    ? error
                    : `${filtered.length} / ${items.length} hồ sơ · theo dõi trạng thái từ NTD`}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="section__link"
                onClick={() => void load()}
                disabled={loading || !user}
              >
                <RefreshCw size={14} /> Làm mới
              </button>
              <Link to="/viec-lam" className="section__link">
                <ArrowLeft size={14} /> Tìm việc thêm
              </Link>
            </div>
          </div>

          {!user ? (
            <div className="empty-state">
              <Briefcase size={40} />
              <p>Đăng nhập ứng viên để xem việc đã nộp hồ sơ.</p>
              <button type="button" className="btn btn--primary" onClick={() => onOpenAuth('login')}>
                Đăng nhập
              </button>
            </div>
          ) : user.accountType !== 'Candidate' ? (
            <div className="empty-state">
              <p>Khu vực này dành cho tài khoản ứng viên.</p>
            </div>
          ) : (
            <>
              <div className="jobs-list-modes">
                {(
                  [
                    ['all', 'Tất cả'],
                    ['active', 'Đang xử lý'],
                    ['done', 'Đã kết thúc'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={`jobs-tab${filter === value ? ' active' : ''}`}
                    onClick={() => setFilter(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {filtered.length === 0 ? (
                <div className="empty-state">
                  <Inbox size={40} />
                  <p>
                    {items.length === 0
                      ? 'Bạn chưa ứng tuyển việc nào.'
                      : 'Không có hồ sơ trong bộ lọc này.'}
                  </p>
                  <Link to="/viec-lam" className="btn btn--primary">
                    Xem việc làm
                  </Link>
                </div>
              ) : (
                <ul className="jobs-list my-apps-list">
                  {filtered.map((app) => {
                    const title = app.job.currentPublishedRevision?.title ?? 'Tin tuyển dụng'
                    const company =
                      app.job.employer.brandName ?? app.job.employer.legalName ?? 'Doanh nghiệp'
                    return (
                      <li key={app.id}>
                        <div className="my-apps-row">
                          <div className="my-apps-row__body">
                            <Link to={`/viec-lam/${app.job.id}`} className="my-apps-row__title">
                              {title}
                            </Link>
                            <div className="my-apps-row__company">{company}</div>
                            <div className="my-apps-row__meta">
                              <span className="my-apps-badge">{statusLabel(app.canonicalStatus)}</span>
                              <span>Mã: {app.confirmationCode}</span>
                              <span>Nộp {new Date(app.submittedAt).toLocaleString('vi-VN')}</span>
                              <span>{jobStatusNote(app.job)}</span>
                            </div>
                            {app.history && app.history.length > 0 ? (
                              <div className="my-apps-history">
                                {app.history.slice(-3).map((h) => (
                                  <small key={h.id}>
                                    {statusLabel(h.toStatus)}
                                    {h.note ? ` — ${h.note}` : ''} ·{' '}
                                    {new Date(h.changedAt).toLocaleDateString('vi-VN')}
                                  </small>
                                ))}
                              </div>
                            ) : null}
                          </div>
                          <Link to={`/viec-lam/${app.job.id}`} className="btn btn--outline">
                            Xem tin
                          </Link>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
      <FloatingBar onOpenAuth={onOpenAuth} />
    </>
  )
}
