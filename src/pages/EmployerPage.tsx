import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Headphones,
  Menu,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import type { AuthMode } from '../components/AuthModal'
import { ApiError, brandsApi, consultApi, jobsApi, type FeaturedBrand } from '../lib/api'
import { useAuth } from '../lib/auth'
import { asset } from '../utils/asset'
import '../employer.css'

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

const HOTLINE = '0904431385'
const HOTLINE_DISPLAY = '0904 431 385'
const TELEGRAM = 'https://t.me/cuakeng'

const attractItems = [
  {
    title: 'Tin tuyển dụng cập nhật liên tục',
    desc: 'Đăng tin trên Tammi Jobs / TopCV demo — tiếp cận ứng viên đang chủ động tìm việc trên web.',
  },
  {
    title: 'Khối Việc làm nổi bật trên trang chủ',
    desc: 'Tin được CMS gắn nổi bật hiện ở trang ứng viên, tăng khả năng được nhìn thấy.',
  },
  {
    title: 'Quản lý ứng viên tập trung',
    desc: 'Xem hồ sơ đã nộp, trạng thái ứng tuyển và CV snapshot ngay trong trang Nhà tuyển dụng.',
  },
  {
    title: 'Công cụ hỗ trợ ứng viên',
    desc: 'Ứng viên dùng tạo CV, MBTI/MI, tính lương Gross-Net — hệ sinh thái giúp thu hút UV chất lượng.',
  },
  {
    title: 'Thương hiệu Pro trên trang chủ',
    desc: 'Khối Thương hiệu lớn tiêu biểu giúp DN hiện diện thương hiệu kèm việc đang mở.',
  },
  {
    title: 'Quyền đóng / gia hạn tin',
    desc: 'Tạm dừng, đóng tin khi đã tuyển đủ, hoặc mở lại kèm gia hạn thời gian hiển thị.',
  },
]

const srpItems = [
  {
    title: 'Đăng tin tuyển dụng',
    desc: 'Tạo tin, chọn thời hạn đăng, gửi duyệt / đăng công khai và theo dõi trên Tin của tôi.',
    to: '/tuyendung/dang-tin',
    cta: 'Đăng tin ngay',
  },
  {
    title: 'Quản lý hồ sơ ứng viên',
    desc: 'Xem danh sách ứng tuyển theo tin, mở CV snapshot và cập nhật trạng thái xử lý.',
    to: '/tuyendung/ung-vien',
    cta: 'Xem ứng viên',
  },
  {
    title: 'Tin đã đăng',
    desc: 'Theo dõi trạng thái Published / Paused / Closed, tạm dừng hoặc mở lại tin khi cần.',
    to: '/tuyendung/tin-dang',
    cta: 'Quản lý tin',
  },
  {
    title: 'Thương hiệu tiêu biểu',
    desc: 'Các thương hiệu Pro hiện trên trang chủ ứng viên — tăng nhận diện khi tuyển dụng.',
    to: '/#pro',
    cta: 'Xem trên trang chủ',
  },
  {
    title: 'Hỗ trợ tư vấn',
    desc: 'Liên hệ hotline / Telegram để được hướng dẫn đăng ký DN, KYC và đăng tin.',
    to: '#tu-van',
    cta: 'Nhận tư vấn',
  },
]

const steps = [
  {
    n: '1',
    title: 'Đăng ký tài khoản Employer',
    desc: 'Đăng nhập OTP, chọn tài khoản nhà tuyển dụng và hoàn thiện hồ sơ doanh nghiệp.',
  },
  {
    n: '2',
    title: 'Đăng tin tuyển dụng',
    desc: 'Tạo tin tại «Đăng tin», chọn thời hạn và theo dõi trong «Tin đã đăng».',
  },
  {
    n: '3',
    title: 'Tiếp nhận và xử lý CV',
    desc: 'Ứng viên nộp hồ sơ → bạn xem tại «Hồ sơ ứng viên» và phản hồi trạng thái.',
  },
]

const faqs = [
  {
    q: 'Trang /tuyendung khác gì trang ứng viên?',
    a: '/tuyendung dành cho doanh nghiệp (đăng tin, quản lý tin, xem ứng viên). Trang chủ TopCV dành cho ứng viên tìm việc và tạo CV.',
  },
  {
    q: 'Tôi có thể đăng tin tuyển dụng miễn phí không?',
    a: 'Có. Sau khi đăng ký tài khoản Employer (và KYC nếu hệ thống yêu cầu), bạn có thể tạo tin tại «Đăng tin tuyển dụng».',
  },
  {
    q: 'Làm sao để tin hiện ở «Việc làm nổi bật»?',
    a: 'Tin cần ở trạng thái Published. CMS có thể gắn «Nổi bật trang chủ»; một số luồng duyệt/đăng cũng tự gắn nổi bật tùy cấu hình demo.',
  },
  {
    q: 'Nhà tuyển dụng xem CV ứng viên ở đâu?',
    a: 'Vào «Hồ sơ ứng viên» (/tuyendung/ung-vien) để xem danh sách nộp hồ sơ và snapshot CV.',
  },
  {
    q: 'Liên hệ hỗ trợ thế nào?',
    a: `Gọi hotline ${HOTLINE_DISPLAY} hoặc chat Telegram @cuakeng.`,
  },
]

const cities = ['Hà Nội', 'Hồ Chí Minh', 'Đà Nẵng', 'Hải Phòng', 'Bắc Ninh', 'Đồng Nai', 'Hưng Yên']

function formatStat(n: number) {
  if (!Number.isFinite(n) || n < 0) return '0'
  if (n >= 1_000_000) {
    const m = n / 1_000_000
    return `${m >= 10 ? Math.round(m) : m.toFixed(1).replace(/\.0$/, '')}M+`
  }
  return n.toLocaleString('vi-VN')
}

export default function EmployerPage({ onOpenAuth }: Props) {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [srp, setSrp] = useState(0)
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
    need: '',
  })
  const [sent, setSent] = useState(false)
  const [formBusy, setFormBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [quota, setQuota] = useState<{ remainingToday: number; maxPerDay: number } | null>(null)
  const [stats, setStats] = useState({
    candidates: 0,
    openJobs: 0,
    hiringCompanies: 0,
    brands: 0,
  })
  const [brands, setBrands] = useState<FeaturedBrand[]>([])

  useEffect(() => {
    document.title = 'TopCV Nhà tuyển dụng - Website đăng tin tuyển dụng uy tín tại Việt Nam'
    window.scrollTo(0, 0)
    return () => {
      document.title = 'TopCV - CV xịn việc làm chất - Tạo CV & Tìm việc miễn phí'
    }
  }, [])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 1280) setMenuOpen(false)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    let cancelled = false
    void Promise.all([jobsApi.marketStats(), brandsApi.list()])
      .then(([market, brandData]) => {
        if (cancelled) return
        setStats({
          candidates: market.candidates,
          openJobs: market.openJobs,
          hiringCompanies: market.hiringCompanies,
          brands: market.brands,
        })
        setBrands(brandData.items.filter((b) => b.isActive).slice(0, 8))
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!user) {
      setQuota(null)
      return
    }
    let cancelled = false
    void consultApi
      .quota()
      .then((q) => {
        if (!cancelled) setQuota({ remainingToday: q.remainingToday, maxPerDay: q.maxPerDay })
      })
      .catch(() => {
        if (!cancelled) setQuota(null)
      })
    return () => {
      cancelled = true
    }
  }, [user?.id])

  const statCards = useMemo(
    () => [
      { value: formatStat(stats.candidates), label: 'Ứng viên trên hệ thống' },
      { value: formatStat(stats.openJobs), label: 'Việc làm đang tuyển' },
      { value: formatStat(stats.hiringCompanies), label: 'Doanh nghiệp đang đăng tin' },
      { value: formatStat(stats.brands), label: 'Thương hiệu Pro đang hiện' },
    ],
    [stats],
  )

  const needLabel = (need: string) =>
    (
      {
        '1': 'Đăng tin',
        '2': 'KYC / tài khoản DN',
        '3': 'Xem hồ sơ ứng viên',
        '4': 'Hướng dẫn đăng ký',
        '5': 'Khác',
      } as Record<string, string>
    )[need] || need

  const submitConsult = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.email || !form.phone || !form.city || !form.need) return
    if (!user) {
      onOpenAuth('login')
      setFormError('Đăng nhập để gửi yêu cầu tư vấn (giới hạn theo tài khoản).')
      return
    }
    setFormBusy(true)
    setFormError('')
    setSent(false)
    try {
      const result = await consultApi.submit({
        fullName: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        need: needLabel(form.need),
      })
      setQuota({ remainingToday: result.remainingToday, maxPerDay: result.maxPerDay })
      setSent(true)
      setForm((f) => ({ ...f, need: '' }))
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Gửi yêu cầu thất bại')
    } finally {
      setFormBusy(false)
    }
  }

  const isEmployer = user?.accountType === 'Employer'

  return (
    <div className="epl">
      <header className={`epl-header${menuOpen ? ' epl-header--open' : ''}`}>
        <div className="epl-header__inner">
          <Link to="/tuyendung" className="logo" onClick={() => setMenuOpen(false)}>
            <svg className="logo__mark" viewBox="0 0 48 48" fill="none">
              <rect width="48" height="48" rx="10" fill="#00B14F" />
              <path
                d="M12 14h10.5c4.2 0 7 2.5 7 6.2 0 2.6-1.4 4.6-3.7 5.5L32 34h-5.2l-5.4-7.4H17.2V34H12V14zm5.2 4.2v5.2h4.6c2.1 0 3.3-1 3.3-2.6s-1.2-2.6-3.3-2.6H17.2z"
                fill="#fff"
              />
            </svg>
            <div className="logo__text">
              top<span>cv</span>
            </div>
          </Link>

          <nav className="epl-nav">
            <a href="#giai-phap">Giải pháp</a>
            <a href="#bao-gia">Thương hiệu</a>
            <a href="#lien-he">Liên hệ</a>
            <a href="#ho-tro">Hỗ trợ</a>
          </nav>

          <div className="epl-header__actions">
            <Link to="/" className="epl-btn epl-btn--seeker">
              <Briefcase size={16} />
              Dành cho người tìm việc
            </Link>
            {isEmployer ? (
              <>
                <Link to="/tuyendung/dang-tin" className="epl-btn epl-btn--primary">
                  Đăng tin tuyển dụng
                </Link>
                <Link to="/tuyendung/tin-dang" className="epl-btn epl-btn--ghost" title="Quản trị tin đã đăng">
                  <span
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      lineHeight: 1.2,
                    }}
                  >
                    <strong style={{ fontSize: 13 }}>{user.displayName || user.phone}</strong>
                    <small style={{ opacity: 0.75 }}>Quản trị tin</small>
                  </span>
                </Link>
                <Link to="/tuyendung/ung-vien" className="epl-btn epl-btn--ghost">
                  Ứng viên
                </Link>
                <button type="button" className="epl-btn epl-btn--ghost" onClick={logout}>
                  Đăng xuất
                </button>
              </>
            ) : user ? (
              <>
                <Link to="/tuyendung/dang-tin" className="epl-btn epl-btn--primary">
                  Đăng tin tuyển dụng
                </Link>
                <Link to="/ho-so" className="epl-btn epl-btn--ghost">
                  {user.displayName || user.phone}
                </Link>
                <button type="button" className="epl-btn epl-btn--ghost" onClick={logout}>
                  Đăng xuất
                </button>
              </>
            ) : (
              <>
                <Link to="/tuyendung/dang-tin" className="epl-btn epl-btn--primary">
                  Đăng tin tuyển dụng
                </Link>
                <button
                  type="button"
                  className="epl-btn epl-btn--ghost"
                  onClick={() => onOpenAuth('login')}
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  className="epl-btn epl-btn--ghost"
                  onClick={() => onOpenAuth('register')}
                >
                  Đăng ký <ArrowUpRight size={16} />
                </button>
              </>
            )}
            <button
              type="button"
              className="epl-menu-toggle"
              aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="epl-mobile-nav">
            <div className="epl-mobile-nav__label">Điều hướng</div>
            <a href="#giai-phap" onClick={() => setMenuOpen(false)}>
              Giải pháp
            </a>
            <a href="#bao-gia" onClick={() => setMenuOpen(false)}>
              Thương hiệu
            </a>
            <a href="#lien-he" onClick={() => setMenuOpen(false)}>
              Liên hệ
            </a>
            <a href="#ho-tro" onClick={() => setMenuOpen(false)}>
              Hỗ trợ
            </a>
            <Link to="/" onClick={() => setMenuOpen(false)}>
              Dành cho người tìm việc
            </Link>

            <div className="epl-mobile-nav__label">Tài khoản</div>
            <Link to="/tuyendung/dang-tin" onClick={() => setMenuOpen(false)}>
              Đăng tin tuyển dụng
            </Link>
            {isEmployer && (
              <>
                <Link to="/tuyendung/tin-dang" onClick={() => setMenuOpen(false)}>
                  Tin đã đăng
                </Link>
                <Link to="/tuyendung/ung-vien" onClick={() => setMenuOpen(false)}>
                  Hồ sơ ứng viên
                </Link>
              </>
            )}
            {user && !isEmployer && (
              <Link to="/ho-so" onClick={() => setMenuOpen(false)}>
                {user.displayName || user.phone}
              </Link>
            )}
            {user ? (
              <button
                type="button"
                className="epl-btn epl-btn--ghost"
                onClick={() => {
                  setMenuOpen(false)
                  logout()
                }}
              >
                Đăng xuất
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="epl-btn epl-btn--ghost"
                  onClick={() => {
                    setMenuOpen(false)
                    onOpenAuth('login')
                  }}
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  className="epl-btn epl-btn--primary"
                  onClick={() => {
                    setMenuOpen(false)
                    onOpenAuth('register')
                  }}
                >
                  Đăng ký
                </button>
              </>
            )}
          </div>
        )}
      </header>

      <main>
        <section className="epl-hero">
          <div className="epl-container epl-hero__grid">
            <div className="epl-hero__content">
              <h1>
                Tuyển dụng ứng viên phù hợp{' '}
                <span>
                  trên TopCV <Sparkles size={28} />
                </span>
              </h1>
              <p>
                Đăng tin, quản lý hồ sơ và tiếp cận {formatStat(stats.candidates)} ứng viên đang
                hoạt động trên hệ thống.
              </p>
              <div className="epl-hero__ctas">
                <Link to="/tuyendung/dang-tin" className="epl-btn epl-btn--primary epl-btn--lg">
                  Đăng tin ngay <ArrowRight size={18} />
                </Link>
                <a href="#tu-van" className="epl-btn epl-btn--dark epl-btn--lg">
                  <Headphones size={18} /> Tư vấn tuyển dụng
                </a>
              </div>
            </div>
            <div className="epl-hero__visual">
              <div className="epl-hero__card">
                <img
                  className="epl-hero__img"
                  src={asset('banners/employer-hero-ai.jpg')}
                  alt="Trợ lý tuyển dụng"
                />
                <div className="epl-hero__float epl-hero__float--match">
                  <strong>{formatStat(stats.openJobs)}</strong> tin
                </div>
                <div className="epl-hero__float epl-hero__float--ai">
                  <Sparkles size={14} /> Đăng tin · Xem ứng viên
                </div>
                <p>Theo dõi tin đăng và hồ sơ ứng tuyển ngay trên trang Nhà tuyển dụng.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="epl-stats">
          <div className="epl-container epl-stats__grid">
            {statCards.map((s) => (
              <div key={s.label} className="epl-stat">
                <div className="epl-stat__value">{s.value}</div>
                <div className="epl-stat__label">{s.label}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="epl-section" id="attract">
          <div className="epl-container">
            <div className="epl-section__head">
              <h2>TopCV hỗ trợ nhà tuyển dụng như thế nào?</h2>
              <p>
                Các tính năng đang chạy trên demo: đăng tin, nổi bật trang chủ, quản lý ứng viên và
                thương hiệu Pro.
              </p>
            </div>
            <div className="epl-cards">
              {attractItems.map((item) => (
                <article key={item.title} className="epl-card">
                  <div className="epl-card__icon">
                    <Users size={22} />
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="epl-section epl-section--muted" id="giai-phap">
          <div className="epl-container">
            <div className="epl-section__head">
              <h2>Giải pháp tuyển dụng trên TopCV</h2>
              <p>Các mục dưới đây gắn thẳng vào tính năng đang có trong hệ thống.</p>
            </div>
            <div className="epl-srp">
              <div className="epl-srp__tabs" role="tablist">
                {srpItems.map((item, i) => (
                  <button
                    key={item.title}
                    type="button"
                    role="tab"
                    aria-selected={srp === i}
                    className={srp === i ? 'active' : ''}
                    onClick={() => setSrp(i)}
                  >
                    {item.title}
                  </button>
                ))}
              </div>
              <div className="epl-srp__panel">
                <h3>{srpItems[srp].title}</h3>
                <p>{srpItems[srp].desc}</p>
                {srpItems[srp].to.startsWith('#') ? (
                  <a href={srpItems[srp].to} className="epl-btn epl-btn--primary">
                    {srpItems[srp].cta} <ArrowRight size={16} />
                  </a>
                ) : (
                  <Link to={srpItems[srp].to} className="epl-btn epl-btn--primary">
                    {srpItems[srp].cta} <ArrowRight size={16} />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="epl-section" id="ai">
          <div className="epl-container">
            <div className="epl-section__head">
              <h2>Quy trình tuyển dụng trên nền tảng</h2>
              <p>Từ đăng tin đến xử lý hồ sơ — gói gọn trong vài bước.</p>
            </div>
            <div className="epl-ai-banner">
              <img src={asset('banners/employer-hero-ai.jpg')} alt="Tuyển dụng trên TopCV" />
              <div className="epl-ai-banner__content">
                <span>Nhà tuyển dụng</span>
                <h3>Đăng tin · Nhận CV · Phản hồi ứng viên</h3>
                <p>
                  Quản lý toàn bộ vòng đời tin đăng và hồ sơ ứng tuyển ngay trong khu vực /tuyendung.
                </p>
                <Link to="/tuyendung/dang-tin" className="epl-btn epl-btn--primary" style={{ marginTop: 12 }}>
                  Bắt đầu đăng tin
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="epl-section epl-section--muted" id="dang-tin">
          <div className="epl-container">
            <div className="epl-section__head">
              <h2>Bắt đầu ngay với 3 bước đơn giản</h2>
            </div>
            <div className="epl-steps">
              {steps.map((s) => (
                <div key={s.n} className="epl-step">
                  <div className="epl-step__n">{s.n}</div>
                  <h3>{s.title}</h3>
                  <p>{s.desc}</p>
                </div>
              ))}
            </div>
            <div className="epl-center">
              {isEmployer ? (
                <Link to="/tuyendung/dang-tin" className="epl-btn epl-btn--primary epl-btn--lg">
                  Đăng tin tuyển dụng <ArrowRight size={18} />
                </Link>
              ) : (
                <button
                  type="button"
                  className="epl-btn epl-btn--primary epl-btn--lg"
                  onClick={() => onOpenAuth('register')}
                >
                  Đăng ký tài khoản doanh nghiệp <ArrowRight size={18} />
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="epl-section" id="tu-van">
          <div className="epl-container epl-consult">
            <div>
              <h2>Cần hỗ trợ đăng tin hoặc KYC?</h2>
              <p className="epl-lead">
                Để lại thông tin — yêu cầu được gửi về CMS để đội hỗ trợ xử lý. Mỗi tài khoản tối đa{' '}
                {quota?.maxPerDay ?? 3} lần / 24 giờ để tránh spam.
              </p>
              <div className="epl-hotline">
                <Headphones size={18} /> Hotline:{' '}
                <a href={`tel:${HOTLINE}`}>{HOTLINE_DISPLAY}</a>
                {' · '}
                <a href={TELEGRAM} target="_blank" rel="noreferrer">
                  Telegram @cuakeng
                </a>
              </div>
              {user && quota && (
                <p className="epl-lead" style={{ marginTop: 10, fontSize: 14 }}>
                  Hôm nay còn <strong>{quota.remainingToday}</strong>/{quota.maxPerDay} lượt gửi.
                </p>
              )}
              {!user && (
                <p className="epl-lead" style={{ marginTop: 10, fontSize: 14 }}>
                  Cần <button type="button" className="epl-btn epl-btn--ghost" onClick={() => onOpenAuth('login')} style={{ display: 'inline-flex', padding: '4px 10px', margin: '0 4px' }}>đăng nhập</button> trước khi gửi form.
                </p>
              )}
              <ul className="epl-checks" style={{ marginTop: 16 }}>
                <li>
                  <CheckCircle2 size={18} /> Hướng dẫn tạo tài khoản Employer
                </li>
                <li>
                  <CheckCircle2 size={18} /> Hỗ trợ đăng tin / gắn nổi bật (CMS)
                </li>
                <li>
                  <CheckCircle2 size={18} /> Tra cứu ứng viên đã nộp hồ sơ
                </li>
              </ul>
            </div>
            <form className="epl-form" onSubmit={submitConsult} id="lien-he">
              <h3>Đăng ký nhận tư vấn</h3>
              <input
                placeholder="Họ và tên"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <input
                type="email"
                placeholder="Email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              <input
                placeholder="Số điện thoại"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
              <select
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              >
                <option value="">Chọn tỉnh/thành phố</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                required
                value={form.need}
                onChange={(e) => setForm({ ...form, need: e.target.value })}
              >
                <option value="">Chọn nhu cầu tư vấn</option>
                <option value="1">Tôi muốn được đăng tin</option>
                <option value="2">Tôi muốn tìm hiểu quy trình KYC / tài khoản DN</option>
                <option value="3">Tôi muốn xem hồ sơ ứng viên</option>
                <option value="4">Tôi muốn được hướng dẫn đăng ký tài khoản</option>
                <option value="5">Khác</option>
              </select>
              <button
                type="submit"
                className="epl-btn epl-btn--primary epl-btn--full"
                disabled={formBusy || (quota != null && quota.remainingToday <= 0)}
              >
                {formBusy
                  ? 'Đang gửi...'
                  : !user
                    ? 'Đăng nhập để gửi'
                    : quota && quota.remainingToday <= 0
                      ? 'Đã hết lượt hôm nay'
                      : 'Gửi yêu cầu tư vấn'}
              </button>
              {formError && (
                <div className="epl-form__ok" style={{ color: '#c0392b', background: '#fff5f4' }}>
                  {formError}
                </div>
              )}
              {sent && (
                <div className="epl-form__ok">
                  Đã gửi về CMS. Đội hỗ trợ sẽ liên hệ sớm. Còn {quota?.remainingToday ?? 0} lượt trong
                  24 giờ.
                </div>
              )}
            </form>
          </div>
        </section>

        <section className="epl-section epl-section--muted" id="bao-gia">
          <div className="epl-container">
            <div className="epl-section__head">
              <h2>
                {formatStat(stats.brands || brands.length)} thương hiệu Pro đang hiện trên trang chủ
              </h2>
              <p>Dữ liệu lấy từ khối Thương hiệu lớn tiêu biểu (CMS / API).</p>
            </div>
            <div className="epl-logos">
              {(brands.length
                ? brands
                : Array.from({ length: 4 }).map((_, i) => ({
                    id: `ph-${i}`,
                    name: 'Thương hiệu',
                  }))
              ).map((b) =>
                'logoUrl' in b && b.logoUrl ? (
                  <Link
                    key={b.id}
                    to={`/thuong-hieu/${b.id}`}
                    className="epl-logo-item epl-logo-item--brand"
                    title={b.name}
                  >
                    <img src={String(b.logoUrl)} alt={b.name} />
                    <span>{b.name}</span>
                  </Link>
                ) : (
                  <div key={b.id} className="epl-logo-item">
                    {b.name}
                  </div>
                ),
              )}
            </div>
            <div className="epl-center" style={{ marginTop: 20 }}>
              <Link to="/#pro" className="epl-btn epl-btn--primary">
                Xem trên trang chủ ứng viên
              </Link>
            </div>
          </div>
        </section>

        <section className="epl-section" id="ho-tro">
          <div className="epl-container">
            <div className="epl-section__head">
              <h2>Câu hỏi thường gặp</h2>
            </div>
            <div className="epl-faq">
              {faqs.map((f, i) => (
                <div key={f.q} className={`epl-faq__item${openFaq === i ? ' open' : ''}`}>
                  <button type="button" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                    {f.q}
                    <ChevronDown size={18} />
                  </button>
                  {openFaq === i && <p>{f.a}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="epl-footer">
        <div className="epl-container epl-footer__grid">
          <div>
            <div className="logo" style={{ marginBottom: 12 }}>
              <svg className="logo__mark" viewBox="0 0 48 48" fill="none" width={28} height={28}>
                <rect width="48" height="48" rx="10" fill="#00B14F" />
                <path
                  d="M12 14h10.5c4.2 0 7 2.5 7 6.2 0 2.6-1.4 4.6-3.7 5.5L32 34h-5.2l-5.4-7.4H17.2V34H12V14zm5.2 4.2v5.2h4.6c2.1 0 3.3-1 3.3-2.6s-1.2-2.6-3.3-2.6H17.2z"
                  fill="#fff"
                />
              </svg>
              <div className="logo__text" style={{ color: '#fff' }}>
                top<span>cv</span>
              </div>
            </div>
            <p>
              Hotline:{' '}
              <a href={`tel:${HOTLINE}`} style={{ color: 'inherit' }}>
                {HOTLINE_DISPLAY}
              </a>
            </p>
            <p>
              Telegram:{' '}
              <a href={TELEGRAM} target="_blank" rel="noreferrer" style={{ color: 'inherit' }}>
                @cuakeng
              </a>
            </p>
          </div>
          <div>
            <h4>Giải pháp</h4>
            <Link to="/tuyendung/dang-tin">Đăng tin tuyển dụng</Link>
            <Link to="/tuyendung/tin-dang">Tin đã đăng</Link>
            <Link to="/tuyendung/ung-vien">Hồ sơ ứng viên</Link>
            <a href="#giai-phap">Tổng quan giải pháp</a>
          </div>
          <div>
            <h4>Hỗ trợ</h4>
            <a href="#ho-tro">Câu hỏi thường gặp</a>
            <a href="#tu-van">Nhận tư vấn</a>
            <Link to="/">Dành cho người tìm việc</Link>
            <Link to="/viec-lam">Xem việc đang tuyển</Link>
          </div>
        </div>
        <div className="epl-container epl-footer__bottom">
          © {new Date().getFullYear()} TopCV · Tammi Jobs demo
        </div>
      </footer>
    </div>
  )
}
