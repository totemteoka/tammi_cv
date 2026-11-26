import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Inbox, MapPin, MessageSquare, Wallet } from 'lucide-react'
import { formatSalary, jobsApi, type ApiJob } from '../lib/api'

function replyLabel(job: ApiJob) {
  if (job.employer.verificationStatus === 'Verified') return 'Phản hồi vượt trội'
  return 'Phản hồi trong 24h'
}

export default function ActiveJobs() {
  const [jobs, setJobs] = useState<ApiJob[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      setLoading(true)
      try {
        // Ưu tiên tin nổi bật; nếu ít hơn 4 thì bổ sung tin Published mới nhất
        const featured = await jobsApi.list({
          featured: true,
          sort: 'newest',
          pageSize: 8,
        })
        let items = featured.items
        if (items.length < 4) {
          const more = await jobsApi.list({ sort: 'newest', pageSize: 12 })
          const seen = new Set(items.map((j) => j.id))
          items = [...items, ...more.items.filter((j) => !seen.has(j.id))]
        }
        if (!cancelled) setJobs(items.slice(0, 4))
      } catch {
        if (!cancelled) setJobs([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section className="section active-jobs" id="tram-viec-lam">
      <div className="container">
        <div className="section__header">
          <h2 className="section__title">Trạm Việc Làm Tích Cực Phản Hồi</h2>
          <Link to="/viec-lam?sort=newest" className="section__link">
            Xem tất cả <ArrowRight size={16} />
          </Link>
        </div>
        <p className="active-jobs__desc">
          Khám phá các cơ hội việc làm từ những nhà tuyển dụng thường xuyên xem, xử lý và phản hồi
          hồ sơ ứng viên.
        </p>

        {loading ? (
          <p className="jobs-hint">Đang tải tin phản hồi nhanh...</p>
        ) : jobs.length === 0 ? (
          <div className="empty-state">
            <Inbox size={36} />
            <p>Chưa có tin phù hợp. Xem toàn bộ việc đang tuyển.</p>
            <Link to="/viec-lam" className="btn btn--primary">
              Xem việc làm
            </Link>
          </div>
        ) : (
          <div className="active-jobs__grid">
            {jobs.map((job) => (
              <Link key={job.id} to={`/viec-lam/${job.id}`} className="active-job-card">
                <div className="active-job-card__title">{job.title}</div>
                <div className="active-job-card__company">{job.employer.name}</div>
                <div className="active-job-card__meta">
                  <span>
                    <Wallet size={12} /> {formatSalary(job.salaryMin, job.salaryMax)}
                  </span>
                  <span>
                    <MapPin size={12} /> {job.city ?? job.locationLabel ?? 'Thỏa thuận'}
                  </span>
                </div>
                <div className="active-job-card__reply">
                  <MessageSquare size={14} /> {replyLabel(job)}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
