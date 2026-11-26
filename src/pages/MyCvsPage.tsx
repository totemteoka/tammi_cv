import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, FileText, Plus, RefreshCw } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import FloatingBar from '../components/FloatingBar'
import { ApiError, cvsApi, type CvDocument } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { AuthMode } from '../components/AuthModal'

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

function statusLabel(status: string) {
  if (status === 'Ready') return 'Đã xuất bản'
  if (status === 'Draft') return 'Bản nháp'
  if (status === 'Archived') return 'Đã lưu trữ'
  return status
}

export default function MyCvsPage({ onOpenAuth }: Props) {
  const { user, loading: authLoading } = useAuth()
  const [cvs, setCvs] = useState<CvDocument[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    if (!user || user.accountType !== 'Candidate') return
    setLoading(true)
    setError('')
    try {
      setCvs(await cvsApi.mine())
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không tải được danh sách CV')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    document.title = 'CV của tôi | TopCV'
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
    void load()
  }, [authLoading, user?.id, user?.accountType])

  return (
    <>
      <Header onOpenAuth={onOpenAuth} />
      <main className="cv-page">
        <div className="container">
          <nav className="cv-breadcrumb">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <span>CV của tôi</span>
          </nav>

          <div className="mycv-head">
            <div>
              <h1>CV của tôi</h1>
              <p>Quản lý bản nháp và CV đã xuất bản. Chọn CV để tiếp tục viết hoặc chỉnh sửa.</p>
            </div>
            <div className="mycv-head__actions">
              <button
                type="button"
                className="section__link"
                onClick={() => void load()}
                disabled={loading || !user}
              >
                <RefreshCw size={14} /> {loading ? 'Đang tải...' : 'Làm mới'}
              </button>
              <Link to="/mau-cv" className="btn btn--primary">
                <Plus size={16} /> Tạo CV mới
              </Link>
            </div>
          </div>

          {!user && (
            <div className="mycv-empty">
              <p>Đăng nhập tài khoản Ứng viên để xem CV đã lưu.</p>
              <button type="button" className="btn btn--primary" onClick={() => onOpenAuth('login')}>
                Đăng nhập
              </button>
            </div>
          )}

          {user && user.accountType !== 'Candidate' && (
            <div className="mycv-empty">
              <p>Tài khoản hiện tại không phải Ứng viên. Đăng nhập bằng SĐT ứng viên để quản lý CV.</p>
              <Link to="/" className="profile-page__back">
                <ArrowLeft size={16} /> Về trang chủ
              </Link>
            </div>
          )}

          {error && (
            <p className="jobs-hint" style={{ color: '#c0392b' }}>
              {error}
            </p>
          )}

          {user?.accountType === 'Candidate' && !loading && cvs.length === 0 && !error && (
            <div className="mycv-empty">
              <FileText size={36} />
              <p>Bạn chưa có CV nào. Chọn mẫu để bắt đầu.</p>
              <Link to="/mau-cv" className="btn btn--primary">
                Tạo CV ngay
              </Link>
            </div>
          )}

          {user?.accountType === 'Candidate' && cvs.length > 0 && (
            <div className="mycv-list">
              {cvs.map((cv) => {
                const isDraft = cv.draftStatus === 'Draft'
                return (
                  <article key={cv.id} className="mycv-card">
                    <div className="mycv-card__icon" aria-hidden>
                      <FileText size={22} />
                    </div>
                    <div className="mycv-card__body">
                      <h2>{cv.title}</h2>
                      <p>
                        <span className={`mycv-badge${isDraft ? ' mycv-badge--draft' : ''}`}>
                          {statusLabel(cv.draftStatus)}
                        </span>
                        {cv.template?.templateName ? ` · ${cv.template.templateName}` : ''}
                        {' · '}
                        Cập nhật {new Date(cv.updatedAt).toLocaleString('vi-VN')}
                      </p>
                    </div>
                    <Link to={`/cv/${cv.id}`} className="btn btn--primary">
                      {isDraft ? 'Tiếp tục / Xuất bản' : 'Chỉnh sửa'}
                    </Link>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </main>
      <Footer />
      <FloatingBar onOpenAuth={onOpenAuth} />
    </>
  )
}
