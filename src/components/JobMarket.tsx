import { useEffect, useState } from 'react'
import { jobsApi } from '../lib/api'

type MarketStats = {
  asOf: string
  openJobs: number
  newJobsToday: number
  hiringCompanies: number
  candidates: number
  brands: number
}

function formatStat(n: number) {
  if (!Number.isFinite(n) || n < 0) return '0'
  if (n >= 1_000_000) {
    const m = n / 1_000_000
    return `${m >= 10 ? Math.round(m) : m.toFixed(1).replace(/\.0$/, '')}M+`
  }
  return n.toLocaleString('vi-VN')
}

function formatDate(iso?: string) {
  const d = iso ? new Date(iso) : new Date()
  if (Number.isNaN(d.getTime())) {
    const t = new Date()
    return `${t.getDate()}/${t.getMonth() + 1}/${t.getFullYear()}`
  }
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`
}

export default function JobMarket() {
  const [stats, setStats] = useState<MarketStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      setLoading(true)
      try {
        const data = await jobsApi.marketStats()
        if (!cancelled) setStats(data)
      } catch {
        if (!cancelled) setStats(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [])

  const cards = [
    {
      value: formatStat(stats?.openJobs ?? 0),
      label: 'Việc làm đang tuyển',
    },
    {
      value: formatStat(stats?.newJobsToday ?? 0),
      label: 'Việc làm mới hôm nay',
    },
    {
      value: formatStat(stats?.hiringCompanies ?? 0),
      label: 'Công ty đang tuyển',
    },
    {
      value: formatStat(stats?.candidates ?? 0),
      label: 'Ứng viên trên TopCV',
    },
  ]

  return (
    <section className="section section--white" id="thi-truong">
      <div className="container">
        <div className="section__header">
          <h2 className="section__title">
            Thị trường việc làm hôm nay {formatDate(stats?.asOf)}
          </h2>
        </div>
        <div className="market-grid">
          {cards.map((s) => (
            <div key={s.label} className="market-card">
              <div className="market-card__value">{loading && !stats ? '…' : s.value}</div>
              <div className="market-card__label">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
