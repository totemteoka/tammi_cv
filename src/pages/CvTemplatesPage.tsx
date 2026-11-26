import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Briefcase,
  Grid2x2,
  GraduationCap,
  Monitor,
  Palette,
  Circle,
  Box,
  Crown,
  Lock,
  X,
  Sparkles,
} from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import FloatingBar from '../components/FloatingBar'
import { ApiError, cvsApi, type CvTemplate } from '../lib/api'
import type { AuthMode } from '../components/AuthModal'

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

const FILTERS = [
  { id: 'Tất cả', icon: Grid2x2 },
  { id: 'Đơn giản', icon: Circle },
  { id: 'Chuyên nghiệp', icon: Briefcase },
  { id: 'Hiện đại', icon: Box },
  { id: 'Ấn tượng', icon: Palette },
  { id: 'Harvard', icon: GraduationCap },
  { id: 'ATS', icon: Monitor },
  { id: 'Pro', icon: Crown },
] as const

function parseTags(schemaRef?: string | null) {
  if (!schemaRef) return [] as string[]
  return schemaRef
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function isProTemplate(tpl: CvTemplate) {
  return tpl.code.startsWith('PRO-') || parseTags(tpl.schemaRef).includes('Pro')
}

function accentColor(tpl: CvTemplate) {
  return tpl.assetRef?.startsWith('#') ? tpl.assetRef : '#00B14F'
}

function layoutKey(tpl: CvTemplate) {
  const url = tpl.previewUrl || ''
  if (url.startsWith('pro-') || url.startsWith('free-')) return url
  return isProTemplate(tpl) ? 'pro-executive' : 'free-side'
}

function CvMiniPreview({ tpl }: { tpl: CvTemplate }) {
  const color = accentColor(tpl)
  const layout = layoutKey(tpl)

  if (layout === 'pro-executive') {
    return (
      <div className="cv-mini cv-mini--exec" style={{ ['--cv-accent' as string]: color }}>
        <div className="cv-mini__exec-top" />
        <div className="cv-mini__exec-body">
          <div className="cv-mini__name wide" />
          <div className="cv-mini__line gold" />
          <div className="cv-mini__cols">
            <div className="cv-mini__block" />
            <div className="cv-mini__block" />
          </div>
          <div className="cv-mini__block thin" />
        </div>
      </div>
    )
  }

  if (layout === 'pro-timeline') {
    return (
      <div className="cv-mini cv-mini--timeline" style={{ ['--cv-accent' as string]: color }}>
        <div className="cv-mini__name" />
        <div className="cv-mini__timeline">
          <span />
          <span />
          <span />
        </div>
        <div className="cv-mini__block" />
        <div className="cv-mini__block thin" />
      </div>
    )
  }

  if (layout === 'pro-magazine') {
    return (
      <div className="cv-mini cv-mini--mag" style={{ ['--cv-accent' as string]: color }}>
        <div className="cv-mini__mag-hero" />
        <div className="cv-mini__mag-grid">
          <div className="cv-mini__block" />
          <div className="cv-mini__block" />
          <div className="cv-mini__block thin" />
          <div className="cv-mini__block thin" />
        </div>
      </div>
    )
  }

  if (layout === 'pro-noir') {
    return (
      <div className="cv-mini cv-mini--noir" style={{ ['--cv-accent' as string]: color }}>
        <aside className="cv-mini__side dark" />
        <div className="cv-mini__body">
          <div className="cv-mini__name light" />
          <div className="cv-mini__line" />
          <div className="cv-mini__block muted" />
          <div className="cv-mini__block muted thin" />
        </div>
      </div>
    )
  }

  if (layout === 'pro-dual') {
    return (
      <div className="cv-mini cv-mini--dual" style={{ ['--cv-accent' as string]: color }}>
        <div className="cv-mini__dual-a">
          <div className="cv-mini__avatar" />
          <div className="cv-mini__line short" />
          <div className="cv-mini__block thin" />
        </div>
        <div className="cv-mini__dual-b">
          <div className="cv-mini__name" />
          <div className="cv-mini__block" />
          <div className="cv-mini__block thin" />
        </div>
      </div>
    )
  }

  if (layout === 'pro-serif') {
    return (
      <div className="cv-mini cv-mini--serif" style={{ ['--cv-accent' as string]: color }}>
        <div className="cv-mini__serif-title" />
        <div className="cv-mini__serif-rule" />
        <div className="cv-mini__line" />
        <div className="cv-mini__line short" />
        <div className="cv-mini__block" />
        <div className="cv-mini__block thin" />
      </div>
    )
  }

  return (
    <div className="cv-mini" style={{ ['--cv-accent' as string]: color }}>
      <aside className="cv-mini__side" />
      <div className="cv-mini__body">
        <div className="cv-mini__name" />
        <div className="cv-mini__line" />
        <div className="cv-mini__line short" />
        <div className="cv-mini__block" />
        <div className="cv-mini__block" />
        <div className="cv-mini__block thin" />
      </div>
    </div>
  )
}

function TemplateCard({
  tpl,
  onUsePro,
}: {
  tpl: CvTemplate
  onUsePro: (tpl: CvTemplate) => void
}) {
  const tags = parseTags(tpl.schemaRef).filter((t) => t !== 'Pro')
  const color = accentColor(tpl)
  const pro = isProTemplate(tpl)

  return (
    <article className={`cv-card${pro ? ' cv-card--pro' : ''}`}>
      <div className="cv-card__preview">
        {pro && (
          <span className="cv-card__pro-badge">
            <Crown size={12} /> PRO
          </span>
        )}
        <CvMiniPreview tpl={tpl} />
        <div className="cv-card__overlay">
          {pro ? (
            <button type="button" className="btn btn--primary cv-card__pro-btn" onClick={() => onUsePro(tpl)}>
              <Lock size={16} /> Xem & mở khóa Pro
            </button>
          ) : (
            <Link to={`/tao-cv/${tpl.id}`} className="btn btn--primary">
              Dùng mẫu này
            </Link>
          )}
        </div>
      </div>
      <div className="cv-card__meta">
        <div className="cv-card__colors">
          <span style={{ background: color }} />
          <span style={{ background: '#334155' }} />
          <span style={{ background: pro ? '#C9A227' : '#0F766E' }} />
        </div>
        <h3>
          {tpl.templateName}
          {pro && <span className="cv-card__pro-inline">Pro</span>}
        </h3>
        <div className="cv-card__tags">
          {pro && <span className="cv-tag--pro">Cần gói Pro</span>}
          {tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
      </div>
    </article>
  )
}

export default function CvTemplatesPage({ onOpenAuth }: Props) {
  const [templates, setTemplates] = useState<CvTemplate[]>([])
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('Tất cả')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [proModal, setProModal] = useState<CvTemplate | null>(null)

  useEffect(() => {
    document.title = 'Mẫu CV xin việc chuyên nghiệp | TopCV'
    return () => {
      document.title = 'TopCV - CV xịn việc làm chất - Tạo CV & Tìm việc miễn phí'
    }
  }, [])

  useEffect(() => {
    let alive = true
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const data = await cvsApi.templates()
        if (alive) setTemplates(data)
      } catch (err) {
        if (alive) setError(err instanceof ApiError ? err.message : 'Không tải được mẫu CV')
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  const { freeList, proList } = useMemo(() => {
    const match = (tpl: CvTemplate) =>
      filter === 'Tất cả' || parseTags(tpl.schemaRef).includes(filter)
    const free = templates.filter((t) => !isProTemplate(t) && match(t))
    const pro = templates.filter((t) => isProTemplate(t) && match(t))
    return { freeList: free, proList: pro }
  }, [templates, filter])

  return (
    <>
      <Header onOpenAuth={onOpenAuth} />
      <main className="cv-page">
        <div className="container">
          <nav className="cv-breadcrumb">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <span>Mẫu CV tiếng Việt</span>
          </nav>

          <div className="cv-hero">
            <div>
              <h1>Mẫu CV xin việc tiếng Việt chuẩn 2026</h1>
              <p>
                {templates.filter((t) => !isProTemplate(t)).length} mẫu miễn phí +{' '}
                {templates.filter((t) => isProTemplate(t)).length} mẫu Pro thiết kế cao cấp — xem trước
                miễn phí, dùng mẫu Pro cần gói Pro (thanh toán sẽ mở sau).
              </p>
              <p style={{ marginTop: 10 }}>
                <Link to="/cv-cua-toi" style={{ color: '#00b14f', fontWeight: 600 }}>
                  → Xem CV của tôi (nháp / đã xuất bản)
                </Link>
              </p>
            </div>
          </div>

          <div className="cv-filters" role="tablist" aria-label="Lọc mẫu CV">
            {FILTERS.map(({ id, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={filter === id}
                className={`cv-filter${filter === id ? ' active' : ''}${id === 'Pro' ? ' cv-filter--pro' : ''}`}
                onClick={() => setFilter(id)}
              >
                <Icon size={16} />
                {id}
              </button>
            ))}
          </div>

          {error && (
            <p className="jobs-hint" style={{ color: '#c0392b' }}>
              {error}
            </p>
          )}
          {loading ? (
            <p className="jobs-hint">Đang tải mẫu CV...</p>
          ) : (
            <>
              {filter !== 'Pro' && (
                <section className="cv-section">
                  <div className="cv-section__head">
                    <h2>Mẫu miễn phí</h2>
                    <p>Dùng ngay, không cần gói Pro.</p>
                  </div>
                  {freeList.length === 0 ? (
                    <p className="jobs-hint">Không có mẫu miễn phí theo bộ lọc này.</p>
                  ) : (
                    <div className="cv-grid">
                      {freeList.map((tpl) => (
                        <TemplateCard key={tpl.id} tpl={tpl} onUsePro={setProModal} />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {(filter === 'Tất cả' || filter === 'Pro' || proList.length > 0) && (
                <section className="cv-section cv-section--pro">
                  <div className="cv-section__head">
                    <h2>
                      <Crown size={22} /> Mẫu CV Pro — đẹp hơn, nổi bật hơn
                    </h2>
                    <p>
                      Thiết kế cao cấp để gây ấn tượng NTD. Hiện xem trước được; dùng mẫu sẽ cần mở
                      khóa gói Pro (chưa thu tiền).
                    </p>
                  </div>
                  {proList.length === 0 ? (
                    <p className="jobs-hint">Không có mẫu Pro theo bộ lọc này.</p>
                  ) : (
                    <div className="cv-grid">
                      {proList.map((tpl) => (
                        <TemplateCard key={tpl.id} tpl={tpl} onUsePro={setProModal} />
                      ))}
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
      <FloatingBar onOpenAuth={onOpenAuth} />

      {proModal && (
        <div className="cv-pro-modal" role="dialog" aria-modal="true" aria-labelledby="cv-pro-title">
          <button
            type="button"
            className="cv-pro-modal__backdrop"
            aria-label="Đóng"
            onClick={() => setProModal(null)}
          />
          <div className="cv-pro-modal__panel">
            <button
              type="button"
              className="cv-pro-modal__close"
              aria-label="Đóng"
              onClick={() => setProModal(null)}
            >
              <X size={20} />
            </button>
            <div className="cv-pro-modal__preview" style={{ ['--cv-accent' as string]: accentColor(proModal) }}>
              <CvMiniPreview tpl={proModal} />
            </div>
            <div className="cv-pro-modal__body">
              <span className="cv-card__pro-badge cv-card__pro-badge--static">
                <Crown size={12} /> PRO
              </span>
              <h2 id="cv-pro-title">{proModal.templateName}</h2>
              <p>
                Mẫu này thuộc gói <strong>TopCV Pro</strong>: layout đẹp hơn, màu premium, tối ưu gây
                ấn tượng nhà tuyển dụng.
              </p>
              <ul className="cv-pro-modal__perks">
                <li>
                  <Sparkles size={16} /> Toàn bộ mẫu CV Pro
                </li>
                <li>
                  <Sparkles size={16} /> Xuất bản & chỉnh sửa không giới hạn
                </li>
                <li>
                  <Sparkles size={16} /> Ưu tiên hiển thị hồ sơ (sắp ra mắt)
                </li>
              </ul>
              <div className="cv-pro-modal__price">
                <strong>99.000đ</strong>
                <span>/ tháng (demo — chưa thanh toán)</span>
              </div>
              <button type="button" className="btn btn--primary cv-pro-modal__cta" disabled>
                Mở khóa Pro — sắp mở thanh toán
              </button>
              <p className="cv-pro-modal__note">
                Bạn vẫn dùng được các mẫu miễn phí.{' '}
                <button type="button" className="linkish" onClick={() => setProModal(null)}>
                  Đóng
                </button>
                {' · '}
                <button type="button" className="linkish" onClick={() => onOpenAuth('register')}>
                  Đăng ký tài khoản
                </button>
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
