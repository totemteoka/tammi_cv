import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Briefcase, Building2, MapPin } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import FloatingBar from '../components/FloatingBar'
import {
  ApiError,
  brandsApi,
  formatSalary,
  jobsApi,
  type ApiJob,
  type FeaturedBrand,
  type FeaturedBrandDetail,
} from '../lib/api'
import type { AuthMode } from '../components/AuthModal'

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

function brandAbout(brand: FeaturedBrand) {
  return [
    `${brand.name} là thương hiệu tiêu biểu trong ngành ${brand.industry}, đang đồng hành cùng ứng viên trên TopCV Pro.`,
    `Hiện có khoảng ${brand.jobsCount} vị trí đang mở — từ chuyên viên đến quản lý — phù hợp nhiều cấp độ kinh nghiệm.`,
    'Bạn có thể theo dõi thương hiệu, xem các tin đang tuyển và nộp hồ sơ trực tiếp từ TopCV.',
  ]
}

export default function BrandDetailPage({ onOpenAuth }: Props) {
  const { brandId = '' } = useParams()
  const [brand, setBrand] = useState<FeaturedBrandDetail | null>(null)
  const [jobs, setJobs] = useState<ApiJob[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      if (!brandId) return
      setLoading(true)
      setError('')
      try {
        const data = await brandsApi.get(brandId)
        if (cancelled) return
        setBrand(data)
        document.title = `${data.name} | TopCV Pro`
        try {
          const jobData = await jobsApi.list({
            keyword: data.name,
            pageSize: 8,
            sort: 'newest',
          })
          if (!cancelled) setJobs(jobData.items)
        } catch {
          if (!cancelled) setJobs([])
        }
      } catch (err) {
        if (cancelled) return
        setBrand(null)
        setError(err instanceof ApiError ? err.message : 'Không tải được thương hiệu')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [brandId])

  const cover =
    brand?.coverUrl ||
    'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1400&q=80'

  return (
    <>
      <Header onOpenAuth={onOpenAuth} />
      <main className="brand-page">
        <div className="container">
          <Link to="/#pro" className="brand-page__back">
            <ArrowLeft size={16} /> Thương hiệu lớn tiêu biểu
          </Link>

          {loading && <p className="jobs-hint">Đang tải thương hiệu...</p>}
          {error && (
            <p className="jobs-hint" style={{ color: '#c0392b' }}>
              {error}
            </p>
          )}

          {!loading && brand && (
            <>
              <section
                className="brand-hero"
                style={{ backgroundImage: `url(${cover})` }}
              >
                <div className="brand-hero__shade" />
                <div className="brand-hero__content">
                  <img src={brand.logoUrl} alt={brand.name} className="brand-hero__logo" />
                  <div>
                    <p className="brand-hero__eyebrow">Pro Company · {brand.industry}</p>
                    <h1>{brand.name}</h1>
                    <div className="brand-hero__meta">
                      <span>
                        <Briefcase size={14} /> {brand.jobsCount} việc làm
                      </span>
                      <span>
                        <Building2 size={14} /> {brand.industry}
                      </span>
                    </div>
                    <div className="brand-hero__actions">
                      <Link
                        to={`/viec-lam?q=${encodeURIComponent(brand.name)}`}
                        className="btn btn--primary"
                      >
                        Xem việc đang tuyển
                      </Link>
                      <Link to="/#pro" className="btn btn--follow">
                        Thương hiệu khác
                      </Link>
                    </div>
                  </div>
                </div>
              </section>

              <div className="brand-layout">
                <section className="brand-panel">
                  <h2>Giới thiệu</h2>
                  {brandAbout(brand).map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </section>

                <aside className="brand-panel brand-panel--side">
                  <h2>Thông tin nhanh</h2>
                  <ul className="brand-facts">
                    <li>
                      <strong>Ngành</strong>
                      <span>{brand.industry}</span>
                    </li>
                    <li>
                      <strong>Việc đang mở</strong>
                      <span>{brand.jobsCount}</span>
                    </li>
                    <li>
                      <strong>Nhãn</strong>
                      <span>{brand.isFeatured ? 'Featured Pro' : 'Pro Company'}</span>
                    </li>
                  </ul>
                </aside>
              </div>

              <section className="brand-panel" style={{ marginTop: 16 }}>
                <div className="brand-panel__head">
                  <h2>Việc làm liên quan</h2>
                  <Link to={`/viec-lam?q=${encodeURIComponent(brand.name)}`}>Xem tất cả</Link>
                </div>
                {jobs.length === 0 ? (
                  <p className="workbench-empty">
                    Chưa có tin khớp tên thương hiệu. Bạn vẫn có thể tìm theo ngành{' '}
                    <Link to={`/viec-lam?q=${encodeURIComponent(brand.industry)}`}>
                      {brand.industry}
                    </Link>
                    .
                  </p>
                ) : (
                  <ul className="brand-jobs">
                    {jobs.map((job) => (
                      <li key={job.id}>
                        <Link to={`/viec-lam/${job.id}`} className="brand-job">
                          <div>
                            <strong>{job.title}</strong>
                            <span>{job.employer.name}</span>
                            <small>
                              <MapPin size={12} /> {job.city || 'Thỏa thuận'} ·{' '}
                              {formatSalary(job.salaryMin, job.salaryMax)}
                            </small>
                          </div>
                          <span className="brand-job__cta">Chi tiết</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {brand.related.length > 0 && (
                <section className="brand-panel" style={{ marginTop: 16 }}>
                  <h2>Thương hiệu cùng ngành</h2>
                  <div className="brand-related">
                    {brand.related.map((b) => (
                      <Link key={b.id} to={`/thuong-hieu/${b.id}`} className="company-card">
                        <img src={b.logoUrl} alt={b.name} className="company-card__logo" />
                        <div>
                          <div className="company-card__name">{b.name}</div>
                          <div className="company-card__industry">{b.industry}</div>
                          <div className="company-card__jobs">
                            <Briefcase size={12} /> {b.jobsCount} việc làm
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
      <FloatingBar />
    </>
  )
}
