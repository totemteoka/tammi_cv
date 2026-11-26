import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, CircleAlert, FileSearch, Sparkles } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import FloatingBar from '../components/FloatingBar'
import { ApiError, cvsApi, type CvContent, type CvDocument } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { AuthMode } from '../components/AuthModal'

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

type CheckItem = {
  id: string
  label: string
  hint: string
  ok: boolean
  weight: number
}

function parseContent(raw?: string): Partial<CvContent> {
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw) as Partial<CvContent>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function buildChecks(cv: CvDocument | null): CheckItem[] {
  const c = parseContent(cv?.contentJson)
  const len = (v?: string) => (v || '').trim().length
  return [
    {
      id: 'name',
      label: 'Họ tên đầy đủ',
      hint: 'NTD cần nhận diện ứng viên ngay từ đầu CV.',
      ok: len(c.fullName) >= 3,
      weight: 10,
    },
    {
      id: 'title',
      label: 'Vị trí / headline',
      hint: 'Thêm chức danh mong muốn (vd. Frontend Developer).',
      ok: len(c.title) >= 3,
      weight: 10,
    },
    {
      id: 'contact',
      label: 'Thông tin liên hệ',
      hint: 'Email + số điện thoại giúp NTD chủ động liên hệ.',
      ok: len(c.email) >= 5 && len(c.phone) >= 8,
      weight: 15,
    },
    {
      id: 'objective',
      label: 'Mục tiêu nghề nghiệp',
      hint: 'Viết 2–4 câu định hướng rõ ràng, gắn với vị trí ứng tuyển.',
      ok: len(c.objective) >= 40,
      weight: 15,
    },
    {
      id: 'experience',
      label: 'Kinh nghiệm làm việc',
      hint: 'Mô tả công việc theo STAR: việc làm – hành động – kết quả.',
      ok: len(c.experience) >= 60,
      weight: 20,
    },
    {
      id: 'education',
      label: 'Học vấn',
      hint: 'Trường, chuyên ngành, thời gian học.',
      ok: len(c.education) >= 20,
      weight: 10,
    },
    {
      id: 'skills',
      label: 'Kỹ năng',
      hint: 'Liệt kê kỹ năng cứng/mềm liên quan tin tuyển dụng.',
      ok: len(c.skills) >= 15,
      weight: 15,
    },
    {
      id: 'ready',
      label: 'Đã xuất bản CV',
      hint: 'Xuất bản để dùng khi ứng tuyển trên TopCV.',
      ok: cv?.draftStatus === 'Ready',
      weight: 5,
    },
  ]
}

export default function CvReviewPage({ onOpenAuth }: Props) {
  const { user, loading: authLoading } = useAuth()
  const [cvs, setCvs] = useState<CvDocument[]>([])
  const [cvId, setCvId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = 'CV Review | TopCV'
    return () => {
      document.title = 'TopCV - CV xịn việc làm chất - Tạo CV & Tìm việc miễn phí'
    }
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (!user) return
    if (user.accountType !== 'Candidate') return
    let cancelled = false
    const run = async () => {
      setLoading(true)
      setError('')
      try {
        const list = await cvsApi.mine()
        if (cancelled) return
        setCvs(list)
        setCvId((prev) => prev || list[0]?.id || '')
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Không tải được CV')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [authLoading, user?.id, user?.accountType])

  const selected = useMemo(() => cvs.find((c) => c.id === cvId) ?? null, [cvs, cvId])
  const checks = useMemo(() => buildChecks(selected), [selected])
  const score = useMemo(() => {
    const total = checks.reduce((s, c) => s + c.weight, 0) || 1
    const got = checks.reduce((s, c) => s + (c.ok ? c.weight : 0), 0)
    return Math.round((got / total) * 100)
  }, [checks])

  return (
    <>
      <Header onOpenAuth={onOpenAuth} />
      <main className="cv-review-page">
        <div className="container">
          <Link to="/" className="cv-review-page__back">
            <ArrowLeft size={16} /> Về trang chủ
          </Link>

          <header className="cv-review-hero">
            <div>
              <p className="cv-review-hero__eyebrow">
                <FileSearch size={14} /> CV Review
              </p>
              <h1>Chuyên gia soi CV — săn offer nhanh hơn</h1>
              <p>
                Trên TopCV gốc, mục này là dịch vụ chuyên gia góp ý CV (thường trả phí). Bản demo
                áp dụng <strong>soi CV tự động</strong>: chấm mức hoàn thiện và gợi ý chỉnh sửa ngay
                trên CV của bạn.
              </p>
            </div>
            <div className="cv-review-score" aria-label={`Điểm CV ${score}`}>
              <span>{selected ? score : '—'}</span>
              <small>/ 100</small>
            </div>
          </header>

          {!user && (
            <section className="cv-review-panel">
              <h2>Bắt đầu soi CV</h2>
              <p className="cv-review-panel__muted">
                Đăng nhập tài khoản ứng viên để chọn CV và nhận checklist góp ý.
              </p>
              <button type="button" className="btn btn--primary" onClick={() => onOpenAuth('login')}>
                Đăng nhập để soi CV
              </button>
            </section>
          )}

          {user && user.accountType !== 'Candidate' && (
            <section className="cv-review-panel">
              <p className="cv-review-panel__muted">Chỉ tài khoản ứng viên mới dùng được CV Review.</p>
            </section>
          )}

          {user?.accountType === 'Candidate' && (
            <div className="cv-review-layout">
              <section className="cv-review-panel">
                <h2>Chọn CV cần soi</h2>
                {loading && <p className="cv-review-panel__muted">Đang tải danh sách CV...</p>}
                {error && <p className="jobs-hint" style={{ color: '#c0392b' }}>{error}</p>}
                {!loading && cvs.length === 0 ? (
                  <>
                    <p className="cv-review-panel__muted">Bạn chưa có CV. Tạo CV trước rồi quay lại soi.</p>
                    <Link to="/mau-cv" className="btn btn--primary">
                      Tạo CV ngay
                    </Link>
                  </>
                ) : (
                  <div className="cv-review-pick">
                    <select
                      value={cvId}
                      onChange={(e) => setCvId(e.target.value)}
                      aria-label="Chọn CV"
                    >
                      {cvs.map((cv) => (
                        <option key={cv.id} value={cv.id}>
                          {cv.title} · {cv.draftStatus === 'Ready' ? 'Đã xuất bản' : 'Nháp'}
                        </option>
                      ))}
                    </select>
                    {selected && (
                      <Link to={`/cv/${selected.id}`} className="btn btn--primary">
                        Chỉnh sửa CV
                      </Link>
                    )}
                  </div>
                )}

                {selected && (
                  <>
                    <div className="cv-review-summary">
                      <Sparkles size={16} />
                      {score >= 80
                        ? 'CV khá hoàn chỉnh — có thể ứng tuyển luôn.'
                        : score >= 50
                          ? 'CV tạm ổn — bổ sung các mục còn thiếu để tăng tỉ lệ phản hồi.'
                          : 'CV còn mỏng — ưu tiên hoàn thiện liên hệ, kinh nghiệm và kỹ năng.'}
                    </div>
                    <ul className="cv-review-checks">
                      {checks.map((item) => (
                        <li key={item.id} className={item.ok ? 'ok' : 'miss'}>
                          {item.ok ? <CheckCircle2 size={18} /> : <CircleAlert size={18} />}
                          <div>
                            <strong>{item.label}</strong>
                            <span>{item.hint}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </section>

              <aside className="cv-review-panel">
                <h2>Gợi ý như chuyên gia</h2>
                <ul className="cv-review-tips">
                  <li>Đưa số liệu cụ thể: % tăng trưởng, số user, doanh thu…</li>
                  <li>Khớp kỹ năng với tin tuyển dụng trước khi nộp.</li>
                  <li>Giữ CV 1–2 trang, tiêu đề rõ, tránh lỗi chính tả.</li>
                  <li>Xuất bản CV Ready rồi mới ứng tuyển trên TopCV.</li>
                </ul>
                <Link to="/cv-cua-toi" className="section__link">
                  Quản lý tất cả CV →
                </Link>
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
