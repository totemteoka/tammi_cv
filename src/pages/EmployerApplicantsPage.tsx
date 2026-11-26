import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Eye, FileText, RefreshCw } from 'lucide-react'
import {
  ApiError,
  applicationsApi,
  authApi,
  setEmployerId,
  type EmployerApplication,
} from '../lib/api'
import { useAuth } from '../lib/auth'
import type { AuthMode } from '../components/AuthModal'
import '../employer.css'

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

function statusLabel(status: string) {
  const map: Record<string, string> = {
    Submitted: 'Mới nộp',
    Viewed: 'Đã xem',
    Screening: 'Sàng lọc',
    Interview: 'Phỏng vấn',
    Offer: 'Offer',
    Hired: 'Đã tuyển',
    Rejected: 'Từ chối',
  }
  return map[status] ?? status
}

function asText(value: unknown) {
  if (typeof value === 'string' && value.trim()) return value.trim()
  return ''
}

export default function EmployerApplicantsPage({ onOpenAuth }: Props) {
  const { user, loading: authLoading, logout, refreshMe } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const focusId = searchParams.get('app') || ''

  const [items, setItems] = useState<EmployerApplication[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(focusId || null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  const selected = useMemo(
    () => items.find((i) => i.id === selectedId) ?? items[0] ?? null,
    [items, selectedId],
  )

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
        setItems([])
        setError('Chưa có doanh nghiệp — hãy tạo công ty trước.')
        return
      }
      setEmployerId(employerId)
      const rows = await applicationsApi.employerList()
      setItems(rows)
      if (focusId && rows.some((r) => r.id === focusId)) setSelectedId(focusId)
      else if (!selectedId && rows[0]) setSelectedId(rows[0].id)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không tải được hồ sơ ứng tuyển')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    document.title = 'Ứng viên / CV | Tammi Jobs'
    if (authLoading) return
    if (user?.accountType === 'Employer') void load()
    else setLoading(false)
  }, [authLoading, user?.id, user?.accountType])

  useEffect(() => {
    if (focusId) setSelectedId(focusId)
  }, [focusId])

  const openApp = (id: string) => {
    setSelectedId(id)
    setSearchParams({ app: id })
  }

  const markViewed = async (app: EmployerApplication) => {
    if (app.canonicalStatus !== 'Submitted') return
    try {
      await applicationsApi.updateStatus(app.id, { status: 'Viewed' })
      setItems((prev) =>
        prev.map((row) => (row.id === app.id ? { ...row, canonicalStatus: 'Viewed' } : row)),
      )
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    if (selected && selected.canonicalStatus === 'Submitted') {
      void markViewed(selected)
    }
  }, [selected?.id])

  const updateStatus = async (status: EmployerApplication['canonicalStatus']) => {
    if (!selected) return
    setBusy(true)
    setMsg('')
    setError('')
    try {
      await applicationsApi.updateStatus(selected.id, {
        status: status as 'Viewed' | 'Screening' | 'Interview' | 'Offer' | 'Hired' | 'Rejected',
      })
      setItems((prev) =>
        prev.map((row) => (row.id === selected.id ? { ...row, canonicalStatus: status } : row)),
      )
      setMsg(`Đã cập nhật trạng thái: ${statusLabel(status)}`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Cập nhật trạng thái thất bại')
    } finally {
      setBusy(false)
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

  if (user?.accountType === 'CmsStaff') return <Navigate to="/cms" replace />
  if (user?.accountType === 'Candidate') return <Navigate to="/ho-so" replace />

  const preview = selected?.snapshot.preview
  const rawContent = preview?.contentJson
  const content =
    typeof rawContent === 'string'
      ? (JSON.parse(rawContent || '{}') as Record<string, unknown>)
      : ((rawContent ?? {}) as Record<string, unknown>)
  const fullName = asText(content.fullName) || selected?.candidate.displayName || 'Ứng viên'
  const jobTitle =
    selected?.job.currentPublishedRevision?.title || asText(preview?.title) || 'Tin tuyển dụng'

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
            gap: 16,
            flexWrap: 'wrap',
            marginBottom: 18,
          }}
        >
          <div>
            <h1 style={{ margin: '0 0 6px', fontSize: 28 }}>Ứng viên &amp; CV ứng tuyển</h1>
            <p style={{ margin: 0, color: '#6f7882' }}>
              Xem CV snapshot khi có đơn ứng tuyển (từ thông báo hoặc danh sách bên trái).
            </p>
          </div>
          <button type="button" className="epl-btn epl-btn--ghost" onClick={() => void load()} disabled={loading}>
            <RefreshCw size={16} /> {loading ? 'Đang tải...' : 'Làm mới'}
          </button>
        </div>

        {!user && (
          <div className="epl-card" style={{ padding: 24 }}>
            <p style={{ marginBottom: 12 }}>Đăng nhập Nhà tuyển dụng để xem hồ sơ ứng tuyển.</p>
            <button type="button" className="epl-btn epl-btn--primary" onClick={() => onOpenAuth('login')}>
              Đăng nhập
            </button>
          </div>
        )}

        {user?.accountType === 'Employer' && (
          <>
            {error ? <p style={{ color: '#c0392b', marginBottom: 12 }}>{error}</p> : null}
            {msg ? <p style={{ color: '#0f6e56', marginBottom: 12 }}>{msg}</p> : null}

            {loading ? (
              <p style={{ color: '#6f7882' }}>Đang tải hồ sơ...</p>
            ) : items.length === 0 ? (
              <div className="epl-card" style={{ padding: 32, textAlign: 'center' }}>
                <FileText size={40} style={{ opacity: 0.4, marginBottom: 10 }} />
                <p style={{ color: '#6f7882', marginBottom: 12 }}>Chưa có ứng viên nào nộp hồ sơ.</p>
                <Link to="/tuyendung/tin-dang" className="epl-btn epl-btn--primary">
                  Xem tin đã đăng
                </Link>
              </div>
            ) : (
              <div className="epl-apps">
                <aside className="epl-apps__list">
                  {items.map((app) => {
                    const active = selected?.id === app.id
                    return (
                      <button
                        key={app.id}
                        type="button"
                        className={`epl-apps__item${active ? ' is-active' : ''}`}
                        onClick={() => openApp(app.id)}
                      >
                        <strong>
                          {app.candidate.displayName || 'Ứng viên'}
                          {app.canonicalStatus === 'Submitted' ? (
                            <span className="epl-apps__dot" aria-label="Mới" />
                          ) : null}
                        </strong>
                        <span>{app.job.currentPublishedRevision?.title ?? 'Tin tuyển dụng'}</span>
                        <span className="epl-apps__meta">
                          {statusLabel(app.canonicalStatus)} ·{' '}
                          {new Date(app.submittedAt).toLocaleString('vi-VN')}
                        </span>
                      </button>
                    )
                  })}
                </aside>

                <section className="epl-apps__detail epl-card">
                  {selected ? (
                    <>
                      <div className="epl-apps__detail-head">
                        <div>
                          <h2 style={{ margin: '0 0 4px' }}>{fullName}</h2>
                          <p style={{ margin: 0, color: '#6f7882' }}>
                            Ứng tuyển: <strong>{jobTitle}</strong>
                            <br />
                            Mã hồ sơ: {selected.confirmationCode}
                          </p>
                        </div>
                        <span className="epl-apps__badge">{statusLabel(selected.canonicalStatus)}</span>
                      </div>

                      <div className="epl-apps__actions">
                        {(
                          [
                            ['Viewed', 'Đã xem'],
                            ['Screening', 'Sàng lọc'],
                            ['Interview', 'Phỏng vấn'],
                            ['Offer', 'Offer'],
                            ['Hired', 'Đã tuyển'],
                            ['Rejected', 'Từ chối'],
                          ] as const
                        ).map(([value, label]) => (
                          <button
                            key={value}
                            type="button"
                            className={`epl-btn${selected.canonicalStatus === value ? ' epl-btn--primary' : ' epl-btn--ghost'}`}
                            disabled={busy}
                            onClick={() => void updateStatus(value)}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      <div className="epl-apps__cv">
                        <h3>
                          <Eye size={16} /> CV đã nộp
                        </h3>
                        <div className="epl-apps__cv-grid">
                          <div>
                            <label>Vị trí trên CV</label>
                            <p>{asText(content.title) || asText(preview?.title) || '—'}</p>
                          </div>
                          <div>
                            <label>Email (snapshot)</label>
                            <p>{asText(content.email) || '—'}</p>
                          </div>
                          <div>
                            <label>SĐT (snapshot)</label>
                            <p>{asText(content.phone) || '—'}</p>
                          </div>
                          <div>
                            <label>Địa chỉ</label>
                            <p>{asText(content.address) || '—'}</p>
                          </div>
                        </div>

                        {[
                          ['Mục tiêu', content.objective],
                          ['Kinh nghiệm', content.experience],
                          ['Học vấn', content.education],
                          ['Kỹ năng', content.skills],
                          ['Chứng chỉ', content.certifications],
                        ].map(([label, value]) =>
                          asText(value) ? (
                            <div key={String(label)} className="epl-apps__block">
                              <h4>{String(label)}</h4>
                              <p style={{ whiteSpace: 'pre-wrap' }}>{asText(value)}</p>
                            </div>
                          ) : null,
                        )}

                        {!asText(content.objective) &&
                        !asText(content.experience) &&
                        !asText(content.education) &&
                        !asText(content.skills) ? (
                          <p style={{ color: '#6f7882' }}>
                            Snapshot CV chưa có nội dung chi tiết. Ứng viên có thể mới xuất bản CV
                            trống.
                          </p>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                </section>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
