import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Heart,
  Inbox,
  MapPin,
  Search,
  Wallet,
} from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import FloatingBar from '../components/FloatingBar'
import {
  ApiError,
  cvsApi,
  formatSalary,
  jobsApi,
  type ApiJob,
  type JobListSort,
} from '../lib/api'
import { useAuth } from '../lib/auth'
import type { AuthMode } from '../components/AuthModal'

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

const PAGE_SIZE = 12
const CITY_CHIPS = ['Tất cả', 'Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Hải Phòng', 'Cần Thơ']
const SORT_OPTIONS: Array<{ value: JobListSort; label: string }> = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'updated', label: 'Cập nhật gần đây' },
  { value: 'salary_desc', label: 'Lương cao → thấp' },
  { value: 'salary_asc', label: 'Lương thấp → cao' },
  { value: 'oldest', label: 'Cũ nhất' },
]

function normalizeCityParam(raw: string | null) {
  if (!raw || raw === 'Tất cả') return 'Tất cả'
  return raw
}

function normalizeSortParam(raw: string | null): JobListSort {
  const allowed: JobListSort[] = ['newest', 'oldest', 'salary_desc', 'salary_asc', 'updated']
  return allowed.includes(raw as JobListSort) ? (raw as JobListSort) : 'newest'
}

export default function JobsListPage({ onOpenAuth }: Props) {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const savedOnly = searchParams.get('saved') === '1'
  const urlQ = searchParams.get('q') ?? ''
  const urlCity = normalizeCityParam(searchParams.get('city'))
  const urlSort = normalizeSortParam(searchParams.get('sort'))

  const [keywordInput, setKeywordInput] = useState(urlQ)
  const [keyword, setKeyword] = useState(urlQ.trim())
  const [city, setCity] = useState(urlCity)
  const [sort, setSort] = useState<JobListSort>(urlSort)
  const [page, setPage] = useState(1)
  const [items, setItems] = useState<ApiJob[]>([])
  const [total, setTotal] = useState(0)
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set())
  const [savingId, setSavingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const seqRef = useRef(0)

  // Đồng bộ từ URL (Hero search → /viec-lam?q=&city=&sort=)
  useEffect(() => {
    setKeywordInput(urlQ)
    setKeyword(urlQ.trim())
    setCity(urlCity)
    setSort(urlSort)
    setPage(1)
  }, [urlQ, urlCity, urlSort, savedOnly])

  useEffect(() => {
    document.title = savedOnly ? 'Việc đã lưu | TopCV' : 'Việc làm | TopCV'
    return () => {
      document.title = 'TopCV - CV xịn việc làm chất - Tạo CV & Tìm việc miễn phí'
    }
  }, [savedOnly])

  useEffect(() => {
    const t = window.setTimeout(() => {
      const next = keywordInput.trim()
      setKeyword(next)
      setPage(1)
      if (savedOnly) return
      const nextParams = new URLSearchParams(searchParams)
      if (next) nextParams.set('q', next)
      else nextParams.delete('q')
      if (city && city !== 'Tất cả') nextParams.set('city', city)
      else nextParams.delete('city')
      nextParams.set('sort', sort)
      nextParams.delete('saved')
      const nextStr = nextParams.toString()
      if (nextStr !== searchParams.toString()) setSearchParams(nextParams, { replace: true })
    }, 350)
    return () => window.clearTimeout(t)
  }, [keywordInput])

  useEffect(() => {
    let cancelled = false
    if (!user || user.accountType !== 'Candidate') {
      setSavedIds(new Set())
      return
    }
    void cvsApi
      .savedJobs()
      .then((data) => {
        if (!cancelled) setSavedIds(new Set(data.items.map((i) => i.jobId)))
      })
      .catch(() => {
        if (!cancelled) setSavedIds(new Set())
      })
    return () => {
      cancelled = true
    }
  }, [user?.id, user?.accountType])

  useEffect(() => {
    const seq = ++seqRef.current
    const run = async () => {
      setLoading(true)
      setError('')
      try {
        if (savedOnly) {
          if (!user) {
            onOpenAuth('login')
            setItems([])
            setTotal(0)
            setLoading(false)
            return
          }
          if (user.accountType !== 'Candidate') {
            setError('Chỉ tài khoản ứng viên mới có việc đã lưu')
            setItems([])
            setTotal(0)
            setLoading(false)
            return
          }
          const data = await cvsApi.savedJobs()
          if (seq !== seqRef.current) return
          let list = data.items.map((i) => i.job)
          const kw = keyword.toLowerCase()
          if (kw) {
            list = list.filter(
              (j) =>
                j.title.toLowerCase().includes(kw) ||
                j.employer.name.toLowerCase().includes(kw) ||
                (j.description || '').toLowerCase().includes(kw),
            )
          }
          if (city !== 'Tất cả') {
            const cityKey = city.replace(/^TP\.\s*/, '')
            list = list.filter((j) => (j.city ?? j.locationLabel ?? '').includes(cityKey))
          }
          setSavedIds(new Set(data.items.map((i) => i.jobId)))
          setTotal(list.length)
          setItems(list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE))
        } else {
          // Xem tất cả = mọi tin Published (không giới hạn tin nổi bật trang chủ)
          const data = await jobsApi.list({
            keyword: keyword || undefined,
            city: city === 'Tất cả' ? undefined : city.replace(/^TP\.\s*/, ''),
            sort,
            page,
            pageSize: PAGE_SIZE,
          })
          if (seq !== seqRef.current) return
          setItems(data.items)
          setTotal(data.total)
        }
      } catch (err) {
        if (seq !== seqRef.current) return
        setItems([])
        setTotal(0)
        setError(err instanceof ApiError ? err.message : 'Không tải được danh sách việc làm')
      } finally {
        if (seq === seqRef.current) setLoading(false)
      }
    }
    void run()
  }, [keyword, city, page, sort, savedOnly, user?.id, user?.accountType])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const from = total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1
  const to = Math.min(currentPage * PAGE_SIZE, total)

  const writeListParams = (next: { q?: string; city?: string; sort?: JobListSort }) => {
    const params = new URLSearchParams()
    const qVal = next.q ?? keyword
    const cityVal = next.city ?? city
    const sortVal = next.sort ?? sort
    if (qVal) params.set('q', qVal)
    if (cityVal && cityVal !== 'Tất cả') params.set('city', cityVal)
    params.set('sort', sortVal)
    setSearchParams(params, { replace: true })
  }

  const switchCity = (next: string) => {
    setCity(next)
    setPage(1)
    if (!savedOnly) writeListParams({ city: next })
  }

  const setMode = (saved: boolean) => {
    setPage(1)
    if (saved) setSearchParams({ saved: '1' })
    else writeListParams({})
  }

  const toggleSave = async (jobId: string, e: MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!user) {
      onOpenAuth('login')
      return
    }
    if (user.accountType !== 'Candidate') {
      setError('Chỉ tài khoản ứng viên mới lưu việc được')
      return
    }
    const isSaved = savedIds.has(jobId)
    setSavingId(jobId)
    try {
      if (isSaved) await cvsApi.unsaveJob(jobId)
      else await cvsApi.saveJob(jobId)
      setSavedIds((prev) => {
        const next = new Set(prev)
        if (isSaved) next.delete(jobId)
        else next.add(jobId)
        return next
      })
      if (savedOnly && isSaved) {
        setItems((prev) => prev.filter((j) => j.id !== jobId))
        setTotal((t) => Math.max(0, t - 1))
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không lưu được việc làm')
    } finally {
      setSavingId(null)
    }
  }

  const subtitle = useMemo(() => {
    if (loading) return 'Đang tải danh sách...'
    if (error) return error
    return `Hiển thị ${from}–${to} / ${total} việc · trang ${currentPage}/${totalPages}`
  }, [loading, error, from, to, total, currentPage, totalPages])

  return (
    <>
      <Header onOpenAuth={onOpenAuth} />
      <main className="jobs-list-page">
        <div className="container">
          <nav className="cv-breadcrumb">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <span>{savedOnly ? 'Việc đã lưu' : 'Việc làm'}</span>
          </nav>

          <div className="jobs-list-head">
            <div>
              <h1>{savedOnly ? 'Việc đã lưu' : 'Tất cả việc làm'}</h1>
              <p>{subtitle}</p>
            </div>
            <Link to="/#viec-lam" className="section__link">
              <ArrowLeft size={16} /> Việc làm nổi bật
            </Link>
          </div>

          <div className="jobs-list-modes">
            <button
              type="button"
              className={`jobs-tab${!savedOnly ? ' active' : ''}`}
              onClick={() => setMode(false)}
            >
              Tất cả việc làm
            </button>
            <button
              type="button"
              className={`jobs-tab${savedOnly ? ' active' : ''}`}
              onClick={() => setMode(true)}
            >
              Việc đã lưu
            </button>
          </div>

          <form
            className="jobs-list-filters"
            onSubmit={(e) => {
              e.preventDefault()
              setKeyword(keywordInput.trim())
              setPage(1)
            }}
          >
            <div className="jobs-list-filters__row">
              <label className="jobs-list-search">
                <Search size={16} />
                <input
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  placeholder="Tìm vị trí, công ty, mô tả..."
                  aria-label="Từ khóa tìm việc"
                />
              </label>
              {!savedOnly ? (
                <label className="jobs-list-sort">
                  Sắp xếp
                  <select
                    value={sort}
                    onChange={(e) => {
                      const next = e.target.value as JobListSort
                      setSort(next)
                      setPage(1)
                      writeListParams({ sort: next })
                    }}
                    aria-label="Sắp xếp danh sách"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>
            <div className="jobs-list-chips" role="listbox" aria-label="Lọc theo thành phố">
              {CITY_CHIPS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`filter-chip${city === c ? ' active' : ''}`}
                  onClick={() => switchCity(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </form>

          {loading && items.length === 0 ? (
            <div className="jobs-list-skeleton" aria-hidden>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="jobs-list-skeleton__row" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <Inbox size={40} />
              <p>
                {savedOnly
                  ? 'Chưa lưu việc làm nào. Bấm trái tim trên tin để lưu.'
                  : 'Không tìm thấy việc làm phù hợp.'}
              </p>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  if (savedOnly) setMode(false)
                  else {
                    setKeywordInput('')
                    setKeyword('')
                    setCity('Tất cả')
                    setPage(1)
                  }
                }}
              >
                {savedOnly ? 'Xem tất cả việc làm' : 'Xóa bộ lọc'}
              </button>
            </div>
          ) : (
            <ul className={`jobs-list${loading ? ' is-loading' : ''}`}>
              {items.map((job) => {
                const logo =
                  job.employer.logoUrl ??
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(job.employer.name.slice(0, 2))}&background=00B14F&color=fff&bold=true`
                const isSaved = savedIds.has(job.id)
                return (
                  <li key={job.id}>
                    <div className="jobs-list-row-wrap">
                      <Link to={`/viec-lam/${job.id}`} className="jobs-list-row">
                        <img
                          src={logo}
                          alt=""
                          className="jobs-list-row__logo"
                          loading="lazy"
                          width={48}
                          height={48}
                        />
                        <div className="jobs-list-row__body">
                          <div className="jobs-list-row__title">{job.title}</div>
                          <div className="jobs-list-row__company">{job.employer.name}</div>
                          <div className="jobs-list-row__meta">
                            <span>
                              <Wallet size={13} />
                              {formatSalary(job.salaryMin, job.salaryMax)}
                            </span>
                            <span>
                              <MapPin size={13} />
                              {job.city ?? job.locationLabel ?? 'Việt Nam'}
                            </span>
                            {job.category ? (
                              <span>
                                <Briefcase size={13} />
                                {job.category}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <span className="jobs-list-row__cta">
                          Xem tin <ArrowRight size={14} />
                        </span>
                      </Link>
                      <button
                        type="button"
                        className={`jobs-list-row__heart${isSaved ? ' saved' : ''}`}
                        onClick={(e) => void toggleSave(job.id, e)}
                        disabled={savingId === job.id}
                        aria-label={isSaved ? 'Bỏ lưu' : 'Lưu việc làm'}
                        aria-pressed={isSaved}
                      >
                        <Heart size={18} fill={isSaved ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          {total > 0 ? (
            <div className="jobs-pagination jobs-list-pagination">
              <button
                type="button"
                className="page-btn"
                disabled={currentPage <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Trang trước"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="page-info">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                className="page-btn"
                disabled={currentPage >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Trang sau"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          ) : null}
        </div>
      </main>
      <Footer />
      <FloatingBar onOpenAuth={onOpenAuth} />
    </>
  )
}
