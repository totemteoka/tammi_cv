import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ArrowLeft, Plus, RefreshCw } from 'lucide-react'
import { ApiError, authApi, jobsApi, setEmployerId } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { AuthMode } from '../components/AuthModal'
import '../employer.css'

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

type JobRow = {
  id: string
  postingStatus: string
  expiresAt: string | null
  firstPublishedAt: string | null
  updatedAt: string
  revisions: Array<{ title: string; revisionNumber: number }>
  currentPublishedRevision: { title: string } | null
}

function statusLabel(status: string) {
  switch (status) {
    case 'Published':
      return 'Đang đăng'
    case 'PendingReview':
      return 'Chờ duyệt'
    case 'Draft':
      return 'Nháp'
    case 'Paused':
      return 'Tạm dừng'
    case 'Rejected':
      return 'Từ chối'
    case 'Closed':
      return 'Đã đóng'
    case 'Expired':
      return 'Hết hạn'
    default:
      return status
  }
}

function expiryLabel(expiresAt: string | null) {
  if (!expiresAt) return 'Chưa đặt hạn'
  const d = new Date(expiresAt)
  const overdue = d < new Date()
  return `${overdue ? 'Hết hạn' : 'Hết hạn'} ${d.toLocaleDateString('vi-VN')}`
}

export default function EmployerJobsManagePage({ onOpenAuth }: Props) {
  const { user, loading: authLoading, logout, refreshMe } = useAuth()
  const [jobs, setJobs] = useState<JobRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      await refreshMe().catch(() => undefined)
      const me = (await authApi.me()) as {
        accountType: string
        employerMemberships?: Array<{ employerId: string }>
      }
      const employerId = me.employerMemberships?.[0]?.employerId
      if (!employerId) {
        setJobs([])
        setError('Chưa có doanh nghiệp — hãy tạo công ty trước khi quản trị tin.')
        return
      }
      setEmployerId(employerId)
      const rows = await jobsApi.mine()
      setJobs(rows)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không tải được danh sách tin')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    document.title = 'Quản trị tin đã đăng | Tammi Jobs'
    if (authLoading) return
    if (user?.accountType === 'Employer') void load()
    else setLoading(false)
  }, [authLoading, user?.id, user?.accountType])

  const setStatus = async (
    job: JobRow,
    postingStatus: 'Published' | 'Paused' | 'Closed',
  ) => {
    setBusyId(job.id)
    setError('')
    setMsg('')
    try {
      await jobsApi.updateStatus(job.id, {
        postingStatus,
        extendDays: postingStatus === 'Published' ? 30 : undefined,
      })
      setMsg(
        postingStatus === 'Closed'
          ? `Đã đóng tin «${job.currentPublishedRevision?.title ?? job.revisions[0]?.title ?? 'tin'}».`
          : postingStatus === 'Paused'
            ? 'Đã tạm dừng tin (ẩn khỏi trang tìm việc).'
            : 'Đã mở lại tin · gia hạn 30 ngày.',
      )
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Cập nhật trạng thái thất bại')
    } finally {
      setBusyId(null)
    }
  }

  if (authLoading) {
    return (
      <div className="epl">
        <main className="container" style={{ padding: 48 }}>
          Đang tải...
        </main>
      </div>
    )
  }

  if (user?.accountType === 'CmsStaff') {
    return <Navigate to="/cms" replace />
  }

  if (user?.accountType === 'Candidate') {
    return <Navigate to="/ho-so" replace />
  }

  return (
    <div className="epl">
      <header className="epl-header">
        <div className="epl-header__inner">
          <Link to="/tuyendung" className="logo">
            <svg className="logo__mark" viewBox="0 0 48 48" fill="none">
              <rect width="48" height="48" rx="10" fill="#00B14F" />
              <path
                d="M12 14h10.5c4.2 0 7 2.5 7 6.2 0 2.6-1.4 4.6-3.7 5.5L32 34h-5.2l-5.4-7.4H17.2V34H12V14zm5.2 4.2v5.2h4.6c2.1 0 3.3-1 3.3-2.6s-1.2-2.6-3.3-2.6H17.2z"
                fill="#fff"
              />
            </svg>
            <div className="logo__text">
              top<span>cv</span>
            </div>
          </Link>

          <nav className="epl-nav">
            <Link to="/tuyendung/tin-dang">Tin của tôi</Link>
            <Link to="/tuyendung/dang-tin">Đăng tin mới</Link>
            <Link to="/tuyendung/ung-vien">Ứng viên / CV</Link>
            <Link to="/ho-so">Hồ sơ DN</Link>
          </nav>

          <div className="epl-header__actions">
            <Link to="/tuyendung" className="epl-btn epl-btn--ghost">
              <ArrowLeft size={16} /> Trang NTD
            </Link>
            {user ? (
              <>
                <span className="epl-btn epl-btn--ghost" style={{ cursor: 'default' }}>
                  {user.displayName || user.phone}
                </span>
                <button type="button" className="epl-btn epl-btn--ghost" onClick={logout}>
                  Đăng xuất
                </button>
              </>
            ) : (
              <button type="button" className="epl-btn epl-btn--primary" onClick={() => onOpenAuth('login')}>
                Đăng nhập
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="container" style={{ padding: '28px 16px 64px', maxWidth: 1100 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 16,
            flexWrap: 'wrap',
            marginBottom: 20,
          }}
        >
          <div>
            <h1 style={{ margin: '0 0 6px', fontSize: 28 }}>Quản trị tin đã đăng</h1>
            <p style={{ margin: 0, color: '#6f7882' }}>
              Đặt thời hạn khi đăng tin. Khi đã tuyển đủ, có thể tạm dừng hoặc đóng tin.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="epl-btn epl-btn--ghost" onClick={() => void load()} disabled={loading}>
              <RefreshCw size={16} /> Làm mới
            </button>
            <Link to="/tuyendung/dang-tin" className="epl-btn epl-btn--primary">
              <Plus size={16} /> Đăng tin mới
            </Link>
          </div>
        </div>

        {!user && (
          <div
            style={{
              background: '#fff',
              border: '1px solid #e9eaec',
              borderRadius: 12,
              padding: 24,
            }}
          >
            <p style={{ marginBottom: 12 }}>Đăng nhập Nhà tuyển dụng để quản trị tin.</p>
            <button type="button" className="epl-btn epl-btn--primary" onClick={() => onOpenAuth('login')}>
              Đăng nhập
            </button>
          </div>
        )}

        {user?.accountType === 'Employer' && (
          <div
            style={{
              background: '#fff',
              border: '1px solid #e9eaec',
              borderRadius: 12,
              padding: 20,
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            }}
          >
            {error && <p style={{ color: '#c0392b', marginBottom: 12 }}>{error}</p>}
            {msg && <p style={{ color: '#0f6e56', marginBottom: 12 }}>{msg}</p>}
            {error.includes('doanh nghiệp') && (
              <Link to="/tuyendung/dang-tin" className="epl-btn epl-btn--primary" style={{ marginBottom: 16 }}>
                Tạo doanh nghiệp / Đăng tin
              </Link>
            )}

            {loading ? (
              <p style={{ color: '#6f7882' }}>Đang tải danh sách tin...</p>
            ) : jobs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '32px 12px' }}>
                <p style={{ color: '#6f7882', marginBottom: 14 }}>Bạn chưa có tin tuyển dụng nào.</p>
                <Link to="/tuyendung/dang-tin" className="epl-btn epl-btn--primary">
                  <Plus size={16} /> Đăng tin đầu tiên
                </Link>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: '#6f7882', borderBottom: '1px solid #e9eaec' }}>
                    <th style={{ padding: '10px 8px' }}>Tiêu đề</th>
                    <th style={{ padding: '10px 8px' }}>Trạng thái</th>
                    <th style={{ padding: '10px 8px' }}>Thời hạn</th>
                    <th style={{ padding: '10px 8px' }}>Cập nhật</th>
                    <th style={{ padding: '10px 8px' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((job) => {
                    const title =
                      job.currentPublishedRevision?.title ??
                      job.revisions[0]?.title ??
                      'Tin tuyển dụng'
                    const expired = job.expiresAt ? new Date(job.expiresAt) < new Date() : false
                    return (
                      <tr key={job.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                        <td style={{ padding: '14px 8px' }}>
                          <strong>{title}</strong>
                        </td>
                        <td style={{ padding: '14px 8px' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '4px 10px',
                              borderRadius: 999,
                              background:
                                job.postingStatus === 'Published' && !expired
                                  ? '#e5f7ed'
                                  : job.postingStatus === 'PendingReview'
                                    ? '#fff7ed'
                                    : '#f5f5f5',
                              color:
                                job.postingStatus === 'Published' && !expired
                                  ? '#009643'
                                  : job.postingStatus === 'PendingReview'
                                    ? '#c2410c'
                                    : '#6f7882',
                              fontSize: 12,
                              fontWeight: 700,
                            }}
                          >
                            {expired && job.postingStatus === 'Published'
                              ? 'Hết hạn'
                              : statusLabel(job.postingStatus)}
                          </span>
                        </td>
                        <td style={{ padding: '14px 8px', color: expired ? '#c0392b' : '#6f7882' }}>
                          {expiryLabel(job.expiresAt)}
                        </td>
                        <td style={{ padding: '14px 8px', color: '#6f7882' }}>
                          {new Date(job.updatedAt).toLocaleString('vi-VN')}
                        </td>
                        <td style={{ padding: '14px 8px' }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {job.postingStatus === 'Published' && !expired ? (
                              <>
                                <button
                                  type="button"
                                  className="epl-btn epl-btn--ghost"
                                  disabled={busyId === job.id}
                                  onClick={() => void setStatus(job, 'Paused')}
                                >
                                  Tạm dừng
                                </button>
                                <button
                                  type="button"
                                  className="epl-btn epl-btn--ghost"
                                  disabled={busyId === job.id}
                                  onClick={() => void setStatus(job, 'Closed')}
                                >
                                  Đóng tin
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="epl-btn epl-btn--primary"
                                disabled={busyId === job.id || job.postingStatus === 'PendingReview'}
                                onClick={() => void setStatus(job, 'Published')}
                              >
                                Mở lại (+30 ngày)
                              </button>
                            )}
                            <Link
                              to={`/tuyendung/ung-vien`}
                              className="epl-btn epl-btn--ghost"
                              style={{ textDecoration: 'none' }}
                            >
                              Ứng viên
                            </Link>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
