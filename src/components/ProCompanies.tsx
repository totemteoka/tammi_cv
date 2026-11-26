import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase, Inbox } from 'lucide-react'
import { companyFilters, filterCompanies, type Company } from '../data/mockData'
import { brandsApi, type FeaturedBrand } from '../lib/api'

function mapBrand(b: FeaturedBrand): Company {
  const n = Number.parseInt(b.id.replace(/\D/g, '').slice(-6) || '0', 10)
  return {
    id: Number.isFinite(n) && n > 0 ? n : Date.now() % 1_000_000,
    name: b.name,
    industry: b.industry,
    jobs: b.jobsCount,
    logo: b.logoUrl,
    featured: b.isFeatured,
    cover: b.coverUrl ?? undefined,
    apiId: b.id,
  }
}

export default function ProCompanies() {
  const [filter, setFilter] = useState('Tất cả')
  const [industries, setIndustries] = useState<string[]>(companyFilters)
  const [apiList, setApiList] = useState<Company[] | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    ;(async () => {
      setLoading(true)
      try {
        const data = await brandsApi.list(filter)
        if (!alive) return
        setIndustries(data.industries.length ? data.industries : companyFilters)
        setApiList(data.items.map(mapBrand))
      } catch {
        if (!alive) return
        setApiList(null)
        setIndustries(companyFilters)
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [filter])

  const list = useMemo(() => {
    if (apiList) return apiList
    return filterCompanies(filter)
  }, [apiList, filter])

  const featured = list.find((c) => c.featured) ?? list[0]
  const rest = list.filter((c) => c.id !== featured?.id).slice(0, 8)

  return (
    <section className="pro-section" id="pro">
      <div className="container">
        <div className="pro-box">
          <div className="pro-box__header">
            <div className="pro-box__header-content">
              <div>
                <h2 className="pro-box__title">Thương hiệu lớn tiêu biểu</h2>
                <p className="pro-box__desc">
                  Hàng trăm thương hiệu lớn tiêu biểu đang tuyển dụng trên TopCV Pro.
                  {loading ? ' Đang tải...' : ''}
                </p>
              </div>
              <span className="pro-badge">Pro Company</span>
            </div>
          </div>

          <div className="pro-filters" role="tablist">
            {industries.map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={filter === f}
                className={`pro-filter${filter === f ? ' active' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>

          {!featured ? (
            <div className="empty-state" style={{ margin: 24 }}>
              <Inbox size={40} />
              <p>Chưa có thương hiệu nào trong ngành {filter}.</p>
              <button type="button" className="btn btn--primary" onClick={() => setFilter('Tất cả')}>
                Xem tất cả
              </button>
            </div>
          ) : (
            <div className="pro-grid" key={filter}>
              {featured.apiId ? (
                <Link
                  to={`/thuong-hieu/${featured.apiId}`}
                  className="pro-featured"
                  style={{
                    backgroundImage: `url(${featured.cover ?? 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=80'})`,
                  }}
                >
                  <img src={featured.logo} alt={featured.name} className="pro-featured__logo" />
                  <div className="pro-featured__name">{featured.name}</div>
                  <div className="pro-featured__industry">{featured.industry}</div>
                  <div className="pro-featured__stats">
                    <span>
                      <Briefcase size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
                      {featured.jobs} việc làm
                    </span>
                    <span>{Math.max(1, Math.floor(featured.jobs / 7))} việc quản lý/chuyên gia</span>
                  </div>
                  <div className="pro-featured__actions">
                    <span className="btn btn--gold">Xem thương hiệu</span>
                  </div>
                </Link>
              ) : (
                <div
                  className="pro-featured"
                  style={{
                    backgroundImage: `url(${featured.cover ?? 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=80'})`,
                  }}
                >
                  <img src={featured.logo} alt={featured.name} className="pro-featured__logo" />
                  <div className="pro-featured__name">{featured.name}</div>
                  <div className="pro-featured__industry">{featured.industry}</div>
                  <div className="pro-featured__stats">
                    <span>
                      <Briefcase size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
                      {featured.jobs} việc làm
                    </span>
                  </div>
                </div>
              )}

              <div className="company-cards">
                {rest.map((c) =>
                  c.apiId ? (
                    <Link key={c.apiId} to={`/thuong-hieu/${c.apiId}`} className="company-card">
                      <img src={c.logo} alt={c.name} className="company-card__logo" />
                      <div>
                        <div className="company-card__name">{c.name}</div>
                        <div className="company-card__industry">{c.industry}</div>
                        <div className="company-card__jobs">
                          <Briefcase size={12} /> {c.jobs} việc làm
                        </div>
                      </div>
                    </Link>
                  ) : (
                    <div key={c.id} className="company-card">
                      <img src={c.logo} alt={c.name} className="company-card__logo" />
                      <div>
                        <div className="company-card__name">{c.name}</div>
                        <div className="company-card__industry">{c.industry}</div>
                        <div className="company-card__jobs">
                          <Briefcase size={12} /> {c.jobs} việc làm
                        </div>
                      </div>
                    </div>
                  ),
                )}
              </div>
            </div>
          )}

          <div className="pro-result-count">
            {filter === 'Tất cả'
              ? `${list.length} thương hiệu Pro`
              : `${list.length} thương hiệu ngành ${filter}`}
          </div>
        </div>
      </div>
    </section>
  )
}
