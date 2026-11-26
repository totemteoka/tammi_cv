import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save, CheckCircle2 } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import {
  ApiError,
  candidatesApi,
  cvsApi,
  type CvContent,
  type CvTemplate,
} from '../lib/api'
import { useAuth } from '../lib/auth'
import type { AuthMode } from '../components/AuthModal'

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

const EMPTY: CvContent = {
  fullName: '',
  title: '',
  email: '',
  phone: '',
  address: '',
  objective: '',
  experience: '',
  education: '',
  skills: '',
  certifications: '',
}

function parseContent(raw?: string | null): CvContent {
  if (!raw) return { ...EMPTY }
  try {
    const parsed = JSON.parse(raw) as Partial<CvContent>
    return {
      fullName: String(parsed.fullName ?? ''),
      title: String(parsed.title ?? ''),
      email: String(parsed.email ?? ''),
      phone: String(parsed.phone ?? ''),
      address: String(parsed.address ?? ''),
      objective: String(parsed.objective ?? ''),
      experience: String(parsed.experience ?? ''),
      education: String(parsed.education ?? ''),
      skills: String(parsed.skills ?? ''),
      certifications: String(parsed.certifications ?? ''),
    }
  } catch {
    return { ...EMPTY }
  }
}

function statusLabel(status: string | null | undefined) {
  if (status === 'Ready') return 'Đã xuất bản'
  if (status === 'Draft') return 'Bản nháp'
  if (status === 'Archived') return 'Đã lưu trữ'
  return status || ''
}

function isProTemplate(tpl: CvTemplate | null) {
  if (!tpl) return false
  if (tpl.code.startsWith('PRO-')) return true
  return (tpl.schemaRef || '')
    .split(',')
    .map((s) => s.trim())
    .includes('Pro')
}

export default function CvBuilderPage({ onOpenAuth }: Props) {
  const { templateId = '', cvId = '' } = useParams()
  const isEdit = Boolean(cvId)
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()

  const [template, setTemplate] = useState<CvTemplate | null>(null)
  const [form, setForm] = useState<CvContent>(EMPTY)
  const [cvTitle, setCvTitle] = useState('CV của tôi')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedId, setSavedId] = useState<string | null>(cvId || null)
  const [savedStatus, setSavedStatus] = useState<'Draft' | 'Ready' | null>(null)
  const [prefilled, setPrefilled] = useState(false)
  const prefillKeyRef = useRef('')

  const accent = useMemo(
    () => (template?.assetRef?.startsWith('#') ? template.assetRef : '#00B14F'),
    [template],
  )

  useEffect(() => {
    document.title = isEdit ? 'Chỉnh sửa CV | TopCV' : 'Tạo CV online | TopCV'
    return () => {
      document.title = 'TopCV - CV xịn việc làm chất - Tạo CV & Tìm việc miễn phí'
    }
  }, [isEdit])

  useEffect(() => {
    // Đợi auth xong rồi mới load — tránh bỏ qua hồ sơ khi user còn null
    if (authLoading) return

    let alive = true
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        if (isEdit) {
          if (!user) {
            onOpenAuth('login')
            setError('Đăng nhập Ứng viên để mở CV đã lưu.')
            return
          }
          if (user.accountType !== 'Candidate') {
            setError('Chỉ tài khoản Ứng viên mới xem/sửa được CV.')
            return
          }
          const cv = await cvsApi.get(cvId)
          if (!alive) return
          setSavedId(cv.id)
          setSavedStatus(cv.draftStatus as 'Draft' | 'Ready')
          setCvTitle(cv.title)
          setForm(parseContent(cv.contentJson))
          setTemplate(
            cv.template ??
              (cv.templateId
                ? { id: cv.templateId, code: '', templateName: 'Mẫu CV' }
                : { id: 'unknown', code: '', templateName: 'Mẫu CV' }),
          )
          setPrefilled(true)
          return
        }

        const templates = await cvsApi.templates()
        if (!alive) return

        const tpl = templates.find((t) => t.id === templateId) ?? null
        setTemplate(tpl)
        if (!tpl) {
          setError('Không tìm thấy mẫu CV')
          return
        }
        if (isProTemplate(tpl)) {
          setTemplate(tpl)
          setError('PRO_LOCKED')
          return
        }
        setCvTitle(`CV ${tpl.templateName}`)
        setSavedId(null)
        setSavedStatus(null)

        const prefillKey = `${templateId}:${user?.id ?? 'guest'}`
        const alreadyFilled = prefillKeyRef.current === prefillKey

        // Điền nhanh từ session trước
        if (user && !alreadyFilled) {
          setForm((prev) => ({
            ...prev,
            fullName: prev.fullName || user.displayName || '',
            phone: prev.phone || user.phone || '',
            email: prev.email || user.email || '',
          }))
        }

        if (user?.accountType === 'Candidate' && !alreadyFilled) {
          try {
            const profile = await candidatesApi.me()
            if (!alive) return
            setForm({
              fullName: profile.displayName || user.displayName || '',
              title: profile.headline || '',
              email: profile.email || user.email || '',
              phone: profile.phone || user.phone || '',
              address: profile.currentCity || profile.preferredLocations?.[0] || '',
              objective: '',
              experience:
                profile.experienceYears != null ? `${profile.experienceYears} năm kinh nghiệm` : '',
              education: '',
              skills: profile.preferredIndustries?.length
                ? profile.preferredIndustries.join(', ')
                : '',
              certifications: '',
            })
            prefillKeyRef.current = prefillKey
            setPrefilled(true)
          } catch (err) {
            if (alive) {
              setError(
                err instanceof ApiError
                  ? `Không lấy được hồ sơ để điền CV: ${err.message}`
                  : 'Không lấy được hồ sơ để điền CV',
              )
            }
          }
        }
      } catch (err) {
        if (alive) {
          setError(
            err instanceof ApiError
              ? err.message
              : isEdit
                ? 'Không tải được CV'
                : 'Không tải được mẫu CV',
          )
        }
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [
    templateId,
    cvId,
    isEdit,
    authLoading,
    user?.id,
    user?.accountType,
    user?.phone,
    user?.displayName,
    user?.email,
    onOpenAuth,
  ])

  const setField = <K extends keyof CvContent>(key: K, value: CvContent[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const save = async (draftStatus: 'Draft' | 'Ready') => {
    if (!user) {
      onOpenAuth('login')
      return
    }
    if (user.accountType !== 'Candidate') {
      setError('Chỉ tài khoản Ứng viên mới tạo được CV. Đăng nhập bằng SĐT ứng viên.')
      return
    }
    if (!template) return

    setSaving(true)
    setError('')
    try {
      if (savedId) {
        const updated = await cvsApi.update(savedId, {
          title: cvTitle.trim() || `CV ${template.templateName}`,
          content: form,
          draftStatus,
        })
        setSavedStatus(updated.draftStatus as 'Draft' | 'Ready')
        if (!isEdit) navigate(`/cv/${updated.id}`, { replace: true })
      } else {
        const created = await cvsApi.create({
          title: cvTitle.trim() || `CV ${template.templateName}`,
          templateId: template.id,
          content: form,
          draftStatus,
        })
        setSavedId(created.id)
        setSavedStatus(created.draftStatus as 'Draft' | 'Ready')
        navigate(`/cv/${created.id}`, { replace: true })
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Lưu CV thất bại')
    } finally {
      setSaving(false)
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void save('Ready')
  }

  if (!authLoading && !loading && (error === 'PRO_LOCKED' || (!template && error))) {
    return (
      <>
        <Header onOpenAuth={onOpenAuth} />
        <main className="cv-page">
          <div className="container">
            {error === 'PRO_LOCKED' ? (
              <div className="mycv-empty" style={{ alignItems: 'stretch', maxWidth: 520, margin: '0 auto' }}>
                <h1 style={{ margin: 0, fontSize: 22 }}>Mẫu Pro — cần gói Pro</h1>
                <p>
                  <strong>{template?.templateName}</strong> là mẫu cao cấp. Hiện chưa mở thanh toán;
                  bạn vẫn xem được trên trang mẫu và dùng các mẫu miễn phí.
                </p>
                <Link to="/mau-cv" className="btn btn--primary" style={{ alignSelf: 'center' }}>
                  Xem mẫu Pro / chọn mẫu miễn phí
                </Link>
              </div>
            ) : (
              <>
                <p className="jobs-hint" style={{ color: '#c0392b' }}>{error}</p>
                <Link to={isEdit ? '/cv-cua-toi' : '/mau-cv'} className="profile-page__back">
                  <ArrowLeft size={16} /> {isEdit ? 'CV của tôi' : 'Quay lại chọn mẫu'}
                </Link>
              </>
            )}
          </div>
        </main>
        <Footer />
      </>
    )
  }

  return (
    <>
      <Header onOpenAuth={onOpenAuth} />
      <main className="cv-builder">
        <div className="cv-builder__bar">
          <div className="container cv-builder__bar-inner">
            <button
              type="button"
              className="profile-page__back"
              onClick={() => navigate(isEdit ? '/cv-cua-toi' : '/mau-cv')}
            >
              <ArrowLeft size={16} /> {isEdit ? 'CV của tôi' : 'Danh sách mẫu CV'}
            </button>
            <div className="cv-builder__actions">
              <button
                type="button"
                className="epl-btn epl-btn--ghost"
                disabled={saving || loading}
                onClick={() => void save('Draft')}
              >
                <Save size={16} /> Lưu nháp
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={saving || loading}
                onClick={() => void save('Ready')}
              >
                {saving
                  ? 'Đang lưu...'
                  : savedStatus === 'Ready'
                    ? 'Cập nhật CV'
                    : 'Xuất bản CV'}
              </button>
            </div>
          </div>
        </div>

        <div className="container cv-builder__grid">
          <form className="cv-builder__form" onSubmit={onSubmit}>
            <h1>
              {isEdit ? 'Chỉnh sửa CV' : 'Viết CV'} — {template?.templateName ?? '...'}
            </h1>
            <p className="cv-builder__hint">
              {isEdit
                ? 'Sửa nội dung rồi bấm Xuất bản CV (hoặc Cập nhật) để dùng khi ứng tuyển.'
                : 'Điền thông tin bên trái, xem trước bên phải. Xuất bản CV để dùng khi ứng tuyển.'}
              {prefilled && !isEdit && ' Đã tự điền từ hồ sơ ứng viên của bạn.'}
              {savedStatus && ` Trạng thái: ${statusLabel(savedStatus)}.`}
            </p>

            {error && <p className="jobs-hint" style={{ color: '#c0392b' }}>{error}</p>}
            {savedId && savedStatus && (
              <p className="cv-builder__ok">
                <CheckCircle2 size={16} /> Đã lưu — {statusLabel(savedStatus)}
                {' · '}
                <Link to="/cv-cua-toi">Xem danh sách CV của tôi</Link>
              </p>
            )}

            <label className="profile-field">
              <span>Tiêu đề CV</span>
              <input value={cvTitle} onChange={(e) => setCvTitle(e.target.value)} />
            </label>

            <fieldset className="profile-fieldset">
              <legend>Thông tin cá nhân</legend>
              <div className="profile-field-row">
                <label className="profile-field">
                  <span>Họ và tên</span>
                  <input
                    value={form.fullName}
                    onChange={(e) => setField('fullName', e.target.value)}
                    placeholder="Nguyễn Văn A"
                    required
                  />
                </label>
                <label className="profile-field">
                  <span>Vị trí ứng tuyển</span>
                  <input
                    value={form.title}
                    onChange={(e) => setField('title', e.target.value)}
                    placeholder="Frontend Developer"
                  />
                </label>
              </div>
              <div className="profile-field-row">
                <label className="profile-field">
                  <span>Email</span>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setField('email', e.target.value)}
                  />
                </label>
                <label className="profile-field">
                  <span>Số điện thoại</span>
                  <input
                    value={form.phone}
                    onChange={(e) => setField('phone', e.target.value)}
                  />
                </label>
              </div>
              <label className="profile-field">
                <span>Địa chỉ</span>
                <input
                  value={form.address}
                  onChange={(e) => setField('address', e.target.value)}
                  placeholder="Hà Nội"
                />
              </label>
            </fieldset>

            <label className="profile-field">
              <span>Mục tiêu nghề nghiệp</span>
              <textarea
                rows={3}
                value={form.objective}
                onChange={(e) => setField('objective', e.target.value)}
                placeholder="Mô tả ngắn mục tiêu nghề nghiệp của bạn..."
              />
            </label>

            <label className="profile-field">
              <span>Kinh nghiệm làm việc</span>
              <textarea
                rows={5}
                value={form.experience}
                onChange={(e) => setField('experience', e.target.value)}
                placeholder={'Công ty ABC — Frontend Developer (2022–nay)\n- Xây dựng UI React...'}
              />
            </label>

            <label className="profile-field">
              <span>Học vấn</span>
              <textarea
                rows={3}
                value={form.education}
                onChange={(e) => setField('education', e.target.value)}
                placeholder="Đại học X — Công nghệ thông tin (2018–2022)"
              />
            </label>

            <label className="profile-field">
              <span>Kỹ năng</span>
              <textarea
                rows={3}
                value={form.skills}
                onChange={(e) => setField('skills', e.target.value)}
                placeholder="React, TypeScript, Node.js, ..."
              />
            </label>

            <label className="profile-field">
              <span>Chứng chỉ / Giải thưởng</span>
              <textarea
                rows={2}
                value={form.certifications}
                onChange={(e) => setField('certifications', e.target.value)}
              />
            </label>

            {!user && (
              <p className="jobs-hint">
                Bạn cần{' '}
                <button type="button" className="linkish" onClick={() => onOpenAuth('login')}>
                  đăng nhập Ứng viên
                </button>{' '}
                để lưu CV.
              </p>
            )}
          </form>

          <aside className="cv-preview" style={{ ['--cv-accent' as string]: accent }}>
            <div className="cv-preview__sheet">
              <header className="cv-preview__head">
                <div className="cv-preview__avatar">{(form.fullName || 'A').charAt(0)}</div>
                <div>
                  <h2>{form.fullName || 'Họ và tên'}</h2>
                  <p>{form.title || 'Vị trí ứng tuyển'}</p>
                  <small>
                    {[form.phone, form.email, form.address].filter(Boolean).join(' · ') ||
                      'SĐT · Email · Địa chỉ'}
                  </small>
                </div>
              </header>

              <section>
                <h3>Mục tiêu nghề nghiệp</h3>
                <p>{form.objective || 'Nội dung mục tiêu sẽ hiện tại đây.'}</p>
              </section>
              <section>
                <h3>Kinh nghiệm làm việc</h3>
                <pre>{form.experience || 'Thêm kinh nghiệm làm việc...'}</pre>
              </section>
              <section>
                <h3>Học vấn</h3>
                <pre>{form.education || 'Thêm học vấn...'}</pre>
              </section>
              <section>
                <h3>Kỹ năng</h3>
                <pre>{form.skills || 'Thêm kỹ năng...'}</pre>
              </section>
              {form.certifications && (
                <section>
                  <h3>Chứng chỉ</h3>
                  <pre>{form.certifications}</pre>
                </section>
              )}
            </div>
          </aside>
        </div>
      </main>
      <Footer />
    </>
  )
}
