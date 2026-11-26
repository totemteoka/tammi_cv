import { useEffect, useMemo, useState, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Heart,
  Lightbulb,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Inbox,
  ListFilter,
  ChevronDown,
} from 'lucide-react'
import {
  filterDimensions,
  filterJobs,
  filterOptions,
  officeJobs,
  type FilterDimension,
  type Job,
} from '../data/mockData'
import { ApiError, cvsApi, formatSalary, jobsApi, type ApiJob } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { AuthMode } from './AuthModal'

const PAGE_SIZE = 6

const badgeClass: Record<string, string> = {
  HOT: 'badge--hot',
  'NỔI BẬT': 'badge--featured',
  TOP: 'badge--top',
  GẤP: 'badge--urgent',
}

type Props = {
  keyword?: string
  city?: string
  onOpenAuth?: (mode: AuthMode) => void
}

function mapApiJob(job: ApiJob): Job {
  return {
    id: Number.parseInt(job.id.replace(/\D/g, '').slice(-6) || '0', 10) || Date.now(),
    apiId: job.id,
    title: job.title,
    company: job.employer.name,
    logo:
      job.employer.logoUrl ??
      `https://ui-avatars.com/api/?name=${encodeURIComponent(job.employer.name.slice(0, 2))}&background=00B14F&color=fff&bold=true`,
    salary: formatSalary(job.salaryMin, job.salaryMax),
    location: job.city ?? job.locationLabel ?? 'Việt Nam',
    type: 'office',
    region: 'Khác',
    category: job.category ?? 'Khác',
    experience: job.experienceLevel ?? 'Tất cả',
    salaryBand: 'Thoả thuận',
    badges: job.employer.verificationStatus === 'Verified' ? ['NỔI BẬT'] : undefined,
    verified: job.employer.verificationStatus === 'Verified',
  }
}

export default function FeaturedJobs({ keyword = '', city = '', onOpenAuth }: Props) {
  const { user } = useAuth()
  const [tab, setTab] = useState<'office' | 'general'>('office')
  const [dimension, setDimension] = useState<FilterDimension>('cities')
  const [chip, setChip] = useState('Ngẫu nhiên')
  const [saved, setSaved] = useState<Set<string>>(new Set())
  const [savingId, setSavingId] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [apiJobs, setApiJobs] = useState<Job[] | null>(null)
  const [source, setSource] = useState<'api' | 'mock'>('api')
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      if (!user || user.accountType !== 'Candidate') {
        setSaved(new Set())
        return
      }
      try {
        const data = await cvsApi.savedJobs()
        if (cancelled) return
        setSaved(new Set(data.items.map((i) => i.jobId)))
      } catch {
        if (!cancelled) setSaved(new Set())
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [user?.id, user?.accountType])

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      setLoading(true)
      try {
        // Lấy TOÀN BỘ tin CMS gắn nổi bật — không đẩy chip lọc lên API
        // (tránh chip «TP.HCM» làm mất tin Hà Nội vừa gắn nổi bật)
        const data = await jobsApi.list({
          keyword: keyword || undefined,
          city: city || undefined,
          featured: true,
          sort: 'newest',
          pageSize: 50,
        })
        if (cancelled) return
        setApiJobs(data.items.map(mapApiJob))
        setSource('api')
        setMessage(`Tin nổi bật · ${data.total} việc`)
      } catch {
        if (cancelled) return
        // Không fallback mock — CMS ẩn/hiện tin phải phản ánh đúng trên trang chủ
        setApiJobs([])
        setSource('api')
        setMessage('Không tải được việc làm từ API')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [keyword, city])

  const chips = filterOptions[dimension]
  const filtered = useMemo(() => {
    if (apiJobs && source === 'api') {
      let list = apiJobs
      if (tab === 'general') {
        list = list.filter((j) =>
          /phổ thông|bán hàng|kinh doanh|lao động/i.test(`${j.title} ${j.category}`),
        )
      }
      const chipActive = chip && !['Ngẫu nhiên', 'Tất cả', 'Miền Bắc', 'Miền Nam'].includes(chip)
      if (chipActive) {
        if (dimension === 'cities') {
          const needle = chip.replace('TP. ', '').toLowerCase()
          list = list.filter((j) => j.location.toLowerCase().includes(needle))
        } else if (dimension === 'categories') {
          list = list.filter((j) =>
            j.category.toLowerCase().includes(chip.toLowerCase()),
          )
        } else if (dimension === 'experience') {
          list = list.filter((j) =>
            (j.experience || '').toLowerCase().includes(chip.toLowerCase()),
          )
        }
      }
      return list
    }
    return filterJobs(tab, dimension, chip)
  }, [apiJobs, source, tab, dimension, chip])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const switchTab = (next: 'office' | 'general') => {
    setTab(next)
    setPage(1)
  }

  const switchDimension = (next: FilterDimension) => {
    setDimension(next)
    setChip(filterOptions[next][0])
    setPage(1)
  }

  const switchChip = (next: string) => {
    setChip(next)
    setPage(1)
  }

  const toggleSave = async (job: Job, e?: MouseEvent) => {
    e?.preventDefault()
    e?.stopPropagation()
    if (!job.apiId) return
    if (!user) {
      onOpenAuth?.('login')
      setMessage('Đăng nhập để lưu việc làm')
      return
    }
    if (user.accountType !== 'Candidate') {
      setMessage('Chỉ tài khoản ứng viên mới lưu việc được')
      return
    }
    const key = job.apiId
    const isSaved = saved.has(key)
    setSavingId(key)
    try {
      if (isSaved) await cvsApi.unsaveJob(key)
      else await cvsApi.saveJob(key)
      setSaved((prev) => {
        const next = new Set(prev)
        if (isSaved) next.delete(key)
        else next.add(key)
        return next
      })
      setMessage(isSaved ? 'Đã bỏ lưu việc làm' : 'Đã lưu việc làm')
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : 'Không lưu được việc làm')
    } finally {
      setSavingId(null)
    }
  }

  const dimensionLabel = filterDimensions.find((d) => d.value === dimension)?.label ?? ''

  return (
    <section className="section" id="viec-lam">
      <div className="container">
        <div className="section__header">
          <h2 className="section__title">Việc làm nổi bật</h2>
          <Link to="/viec-lam" className="section__link">
            Xem tất cả <ArrowRight size={16} />
          </Link>
        </div>

        <div className="jobs-tabs" role="tablist">
          <button
            role="tab"
            aria-selected={tab === 'office'}
            className={`jobs-tab${tab === 'office' ? ' active' : ''}`}
            onClick={() => switchTab('office')}
          >
            Việc văn phòng
          </button>
          <button
            role="tab"
            aria-selected={tab === 'general'}
            className={`jobs-tab${tab === 'general' ? ' active' : ''}`}
            onClick={() => switchTab('general')}
          >
            Việc phổ thông
          </button>
        </div>

        <div className="box-filter">
          <div className="box-filter__select-wrap">
            <span className="box-filter__label">
              <ListFilter size={14} />
              Lọc theo:
            </span>
            <div className="box-filter__select">
              <select
                value={dimension}
                onChange={(e) => switchDimension(e.target.value as FilterDimension)}
                aria-label="Loại bộ lọc"
              >
                {filterDimensions.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="box-filter__caret" />
            </div>
          </div>

          <div className="jobs-filters__scroll" key={dimension}>
            {chips.map((item) => (
              <button
                key={item}
                className={`filter-chip${chip === item ? ' active' : ''}`}
                onClick={() => switchChip(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="jobs-hint">
          <Lightbulb size={16} />
          <span>
            {loading ? 'Đang tải việc làm...' : message}
            {(keyword || city) && (
              <>
                {' · '}
                Tìm: <strong>{[keyword, city].filter(Boolean).join(' / ')}</strong>
              </>
            )}
            {' — '}
            {filtered.length} việc làm
            {source === 'mock' && ` (mock ${officeJobs.length}+)`}
          </span>
        </div>

        {visible.length === 0 ? (
          <div className="empty-state">
            <Inbox size={40} />
            <p>
              Chưa có nhiều việc làm {tab === 'general' ? 'phổ thông' : 'văn phòng'} nổi bật theo bộ
              lọc {dimensionLabel.toLowerCase()} “{chip}”.
            </p>
            <button className="btn btn--primary" onClick={() => switchChip(chips[0])}>
              Xóa bộ lọc
            </button>
          </div>
        ) : (
          <div className="jobs-grid" key={`${tab}-${dimension}-${chip}-${currentPage}-${source}`}>
            {visible.map((job) => {
              const key = job.apiId ?? String(job.id)
              return (
                <article key={key} className="job-card">
                  <img src={job.logo} alt={job.company} className="job-card__logo" />
                  <div className="job-card__body">
                    {job.badges && job.badges.length > 0 && (
                      <div className="job-card__badges">
                        {job.badges.map((b) => (
                          <span key={b} className={`badge ${badgeClass[b]}`}>
                            {b}
                          </span>
                        ))}
                      </div>
                    )}
                    {job.apiId ? (
                      <Link to={`/viec-lam/${job.apiId}`} className="job-card__title">
                        {job.title}
                      </Link>
                    ) : (
                      <span className="job-card__title">{job.title}</span>
                    )}
                    <div className="job-card__company">{job.company}</div>
                    <div className="job-card__meta">
                      <span className="job-card__tag">{job.salary}</span>
                      <span className="job-card__tag">{job.location}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`job-card__heart${saved.has(key) ? ' saved' : ''}`}
                    onClick={(e) => void toggleSave(job, e)}
                    disabled={savingId === key}
                    aria-label={saved.has(key) ? 'Bỏ lưu việc làm' : 'Lưu việc làm'}
                    aria-pressed={saved.has(key)}
                    title={saved.has(key) ? 'Đã lưu' : 'Lưu việc làm'}
                  >
                    <Heart size={18} fill={saved.has(key) ? 'currentColor' : 'none'} />
                  </button>
                </article>
              )
            })}
          </div>
        )}

        {filtered.length > 0 && (
          <div className="jobs-pagination">
            <button
              className="page-btn"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Trang trước"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="page-info">
              {currentPage} / {totalPages} trang
            </span>
            <button
              className="page-btn"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Trang sau"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
