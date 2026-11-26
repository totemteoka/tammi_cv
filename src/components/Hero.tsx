import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, MapPin, ChevronRight, ChevronLeft, ChevronDown } from 'lucide-react'
import { categories, banners } from '../data/mockData'
import { asset } from '../utils/asset'

const CITY_OPTIONS = [
  '',
  'Hà Nội',
  'TP. Hồ Chí Minh',
  'Đà Nẵng',
  'Hải Phòng',
  'Cần Thơ',
  'Bình Dương',
  'Đồng Nai',
]

type Props = {
  onSearch?: (payload: { keyword: string; city: string }) => void
  keyword?: string
  city?: string
}

export default function Hero({ onSearch, keyword = '', city = '' }: Props) {
  const navigate = useNavigate()
  const [slide, setSlide] = useState(0)
  const [q, setQ] = useState(keyword)
  const [loc, setLoc] = useState(city)

  useEffect(() => {
    const timer = setInterval(() => {
      setSlide((s) => (s + 1) % banners.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    setQ(keyword)
    setLoc(city)
  }, [keyword, city])

  const prev = () => setSlide((s) => (s - 1 + banners.length) % banners.length)
  const next = () => setSlide((s) => (s + 1) % banners.length)

  const goSearch = (payload: { keyword: string; city: string }) => {
    onSearch?.(payload)
    const params = new URLSearchParams()
    if (payload.keyword) params.set('q', payload.keyword)
    if (payload.city) params.set('city', payload.city)
    params.set('sort', 'newest')
    navigate(`/viec-lam?${params.toString()}`)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    goSearch({ keyword: q.trim(), city: loc.trim() })
  }

  return (
    <section className="hero">
      <h1 className="hero__title">
        TopCV - Tạo CV, Tìm việc làm, <span>Tuyển dụng hiệu quả</span>
      </h1>

      <form className="search-box" onSubmit={submit}>
        <div className="search-box__field">
          <Search />
          <input
            type="text"
            placeholder="Vị trí tuyển dụng, tên công ty"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Từ khóa tìm việc"
          />
        </div>
        <div className="search-box__divider" />
        <label className="search-box__location">
          <MapPin />
          <select
            value={loc}
            onChange={(e) => setLoc(e.target.value)}
            aria-label="Chọn địa điểm"
          >
            <option value="">Tất cả địa điểm</option>
            {CITY_OPTIONS.filter(Boolean).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <ChevronDown size={16} className="search-box__caret" aria-hidden />
        </label>
        <button className="btn btn--search" type="submit">
          <Search size={18} />
          Tìm kiếm
        </button>
      </form>

      <div className="hero__content">
        <aside className="category-panel">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className="category-panel__item"
              onClick={() => goSearch({ keyword: cat, city: loc.trim() })}
            >
              <span>{cat}</span>
              <ChevronRight />
            </button>
          ))}
        </aside>

        <div className="banner-slider">
          {banners.map((b, i) => (
            <div
              key={b.id}
              className={`banner-slide${i === slide ? ' active' : ''}`}
              style={{ background: b.bg }}
            >
              {b.image && (
                <img
                  className="banner-slide__img"
                  src={asset(b.image)}
                  alt={b.title}
                  loading={i === 0 ? 'eager' : 'lazy'}
                />
              )}
              <div className="banner-slide__overlay" />
              <div className="banner-slide__body">
                <div className="banner-slide__title">{b.title}</div>
                <div className="banner-slide__sub">{b.subtitle}</div>
                <a href="#kham-pha" className="banner-slide__cta">
                  {b.cta}
                </a>
              </div>
            </div>
          ))}
          <button className="banner-nav banner-nav--prev" onClick={prev} aria-label="Previous">
            <ChevronLeft size={20} />
          </button>
          <button className="banner-nav banner-nav--next" onClick={next} aria-label="Next">
            <ChevronRight size={20} />
          </button>
          <div className="banner-dots">
            {banners.map((_, i) => (
              <button
                key={i}
                className={`banner-dot${i === slide ? ' active' : ''}`}
                onClick={() => setSlide(i)}
                aria-label={`Slide ${i + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
