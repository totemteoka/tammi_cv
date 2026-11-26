import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ChevronDown, Menu, X } from 'lucide-react'
import { accountTypeLabel, useAuth } from '../lib/auth'
import { toolsCalculators, toolsDiscover } from '../data/toolsMenu'
import { ToolIcon } from './ToolIcons'
import NotificationBell from './NotificationBell'
import type { AuthMode } from './AuthModal'

type NavItem =
  | { href: string; label: string; type: 'hash' | 'route'; auth?: 'candidate' }
  | { href: string; label: string; type: 'tools' }

const candidateNav: NavItem[] = [
  { href: '/viec-lam', label: 'Việc làm', type: 'route' },
  { href: '/mau-cv', label: 'Tạo CV', type: 'route', auth: 'candidate' },
  { href: '/cv-cua-toi', label: 'CV của tôi', type: 'route', auth: 'candidate' },
  { href: '/cong-cu', label: 'Công cụ', type: 'tools' },
  { href: '#cam-nang', label: 'Cẩm nang nghề nghiệp', type: 'hash' },
]

const employerNav: NavItem[] = [
  { href: '/tuyendung/tin-dang', label: 'Tin của tôi', type: 'route' },
  { href: '/tuyendung/dang-tin', label: 'Đăng tin', type: 'route' },
  { href: '/tuyendung/ung-vien', label: 'Ứng viên / CV', type: 'route' },
  { href: '/ho-so', label: 'Hồ sơ DN', type: 'route' },
]

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

export default function Header({ onOpenAuth }: Props) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const toolsRef = useRef<HTMLDivElement>(null)
  const closeTimer = useRef<number | null>(null)

  const isEmployer = user?.accountType === 'Employer'
  const isCms = user?.accountType === 'CmsStaff'
  const navItems = useMemo(() => {
    if (isEmployer) return employerNav
    if (isCms) return [] as NavItem[]
    return candidateNav
  }, [isEmployer, isCms])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!toolsRef.current?.contains(e.target as Node)) setToolsOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setToolsOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const close = () => setOpen(false)

  const openAuth = (mode: AuthMode) => {
    close()
    onOpenAuth(mode)
  }

  const goCandidateRoute = (href: string, auth?: 'candidate') => {
    if (auth === 'candidate' && (!user || user.accountType !== 'Candidate')) {
      openAuth('login')
      return
    }
    close()
    navigate(href)
  }

  const openTools = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current)
    setToolsOpen(true)
  }

  const scheduleCloseTools = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => setToolsOpen(false), 160)
  }

  const accountHome =
    user?.accountType === 'CmsStaff'
      ? '/cms'
      : user?.accountType === 'Employer'
        ? '/tuyendung/tin-dang'
        : '/ho-so'

  return (
    <header className={`header${open ? ' header--open' : ''}`}>
      <div className="header__inner">
        <Link to={isEmployer ? '/tuyendung' : isCms ? '/cms' : '/'} className="logo" onClick={close}>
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

        <nav className="nav">
          {navItems.map((item) => {
            if (item.type === 'tools') {
              return (
                <div
                  key={item.href}
                  className={`nav__dropdown${toolsOpen ? ' is-open' : ''}`}
                  ref={toolsRef}
                  onMouseEnter={openTools}
                  onMouseLeave={scheduleCloseTools}
                >
                  <button
                    type="button"
                    className="nav__item nav__item--btn"
                    aria-expanded={toolsOpen}
                    aria-haspopup="true"
                    onClick={() => {
                      if (toolsOpen) {
                        setToolsOpen(false)
                        navigate('/cong-cu')
                      } else {
                        setToolsOpen(true)
                      }
                    }}
                  >
                    {item.label} <ChevronDown />
                  </button>
                  {toolsOpen && (
                    <div
                      className="nav-mega"
                      onMouseEnter={openTools}
                      onMouseLeave={scheduleCloseTools}
                    >
                      <div className="nav-mega__col">
                        <div className="nav-mega__heading">Khám phá và nâng cấp bản thân</div>
                        <div className="nav-mega__list">
                          {toolsDiscover.map((tool) => (
                            <Link
                              key={tool.id}
                              to={tool.href}
                              className="nav-mega__item"
                              onClick={() => setToolsOpen(false)}
                            >
                              <span className="nav-mega__icon" style={{ background: tool.color }}>
                                <ToolIcon name={tool.icon} size={18} />
                              </span>
                              <span>
                                {tool.title}
                                {tool.badge ? (
                                  <span className="nav-mega__badge">{tool.badge}</span>
                                ) : null}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                      <div className="nav-mega__divider" />
                      <div className="nav-mega__col">
                        <div className="nav-mega__heading">Công cụ</div>
                        <div className="nav-mega__list">
                          {toolsCalculators.map((tool) => (
                            <Link
                              key={tool.id}
                              to={tool.href}
                              className="nav-mega__item"
                              onClick={() => setToolsOpen(false)}
                            >
                              <span className="nav-mega__icon" style={{ background: tool.color }}>
                                <ToolIcon name={tool.icon} size={18} />
                              </span>
                              <span>{tool.title}</span>
                            </Link>
                          ))}
                        </div>
                        <button
                          type="button"
                          className="nav-mega__all"
                          onClick={() => {
                            setToolsOpen(false)
                            navigate('/cong-cu')
                          }}
                        >
                          Xem tất cả công cụ <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            }

            if (item.type === 'route') {
              if (item.auth === 'candidate') {
                return (
                  <button
                    key={item.href}
                    type="button"
                    className="nav__item nav__item--btn"
                    onClick={() => goCandidateRoute(item.href, item.auth)}
                  >
                    {item.label}
                  </button>
                )
              }
              return (
                <Link key={item.href} to={item.href} className="nav__item">
                  {item.label}
                </Link>
              )
            }

            return (
              <a key={item.href} href={item.href} className="nav__item">
                {item.label}
              </a>
            )
          })}
          {!isEmployer && !isCms ? (
            <a href="#pro" className="nav__pro">
              TopCV <span className="nav__pro-badge">Pro</span>
            </a>
          ) : null}
        </nav>

        <div className="header__actions">
          <NotificationBell />
          {user ? (
            <>
              <Link
                to={accountHome}
                className="header__user header__user--link"
                title={
                  isCms
                    ? 'Cổng CMS admin'
                    : isEmployer
                      ? 'Quản trị tin đã đăng'
                      : 'Hồ sơ cá nhân'
                }
              >
                <span className="header__user-name">{user.displayName || user.phone}</span>
                <span className="header__user-type">{accountTypeLabel(user.accountType)}</span>
              </Link>
              <button type="button" className="btn btn--outline" onClick={logout}>
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn--outline" onClick={() => openAuth('register')}>
                Đăng ký
              </button>
              <button type="button" className="btn btn--primary" onClick={() => openAuth('login')}>
                Đăng nhập
              </button>
            </>
          )}
          {!isEmployer && !isCms ? (
            <Link to="/tuyendung" className="btn btn--employer">
              Đăng tuyển & tìm hồ sơ
            </Link>
          ) : null}
          <button
            className="menu-toggle"
            aria-label={open ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      <div className={`mobile-nav${open ? ' open' : ''}`} aria-hidden={!open}>
        <div className="mobile-nav__links">
          {navItems.map((item) =>
            item.type === 'hash' ? (
              <a key={item.href} href={item.href} className="mobile-nav__link" onClick={close}>
                {item.label}
              </a>
            ) : item.type === 'route' && item.auth === 'candidate' ? (
              <button
                key={item.href}
                type="button"
                className="mobile-nav__link"
                onClick={() => goCandidateRoute(item.href, item.auth)}
              >
                {item.label}
              </button>
            ) : (
              <Link key={item.href} to={item.href} className="mobile-nav__link" onClick={close}>
                {item.label}
              </Link>
            ),
          )}
          {!isEmployer && !isCms ? (
            <>
              <a href="#pro" className="mobile-nav__link" onClick={close}>
                TopCV Pro
              </a>
              <div className="mobile-nav__tools">
                <div className="mobile-nav__tools-title">Công cụ nổi bật</div>
                {[...toolsDiscover.slice(0, 2), ...toolsCalculators.slice(0, 3)].map((tool) => (
                  <Link
                    key={tool.id}
                    to={tool.href}
                    className="mobile-nav__tool"
                    onClick={close}
                  >
                    <span className="nav-mega__icon" style={{ background: tool.color }}>
                      <ToolIcon name={tool.icon} size={16} />
                    </span>
                    {tool.title}
                  </Link>
                ))}
              </div>
            </>
          ) : null}
        </div>
        <div className="mobile-nav__actions">
          {user ? (
            <>
              <Link to={accountHome} className="header__user header__user--link" onClick={close}>
                <span className="header__user-name">{user.displayName || user.phone}</span>
                <span className="header__user-type">{accountTypeLabel(user.accountType)}</span>
              </Link>
              <button
                type="button"
                className="btn btn--outline"
                onClick={() => {
                  logout()
                  close()
                }}
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn--outline" onClick={() => openAuth('register')}>
                Đăng ký
              </button>
              <button type="button" className="btn btn--primary" onClick={() => openAuth('login')}>
                Đăng nhập
              </button>
            </>
          )}
          {!isEmployer && !isCms ? (
            <Link to="/tuyendung" className="btn btn--employer" onClick={close}>
              Đăng tuyển & tìm hồ sơ
            </Link>
          ) : null}
        </div>
      </div>
      {open && <div className="mobile-nav__backdrop" onClick={close} />}
    </header>
  )
}
