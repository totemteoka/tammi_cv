import { useEffect, useState } from 'react'
import { ArrowDown, Heart, Headphones, MessageSquare, User } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { cvsApi } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { AuthMode } from './AuthModal'

type Props = {
  onOpenAuth?: (mode: AuthMode) => void
}

export default function FloatingBar({ onOpenAuth }: Props) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [savedCount, setSavedCount] = useState(0)

  useEffect(() => {
    let cancelled = false
    if (!user || user.accountType !== 'Candidate') {
      setSavedCount(0)
      return
    }
    void cvsApi
      .savedJobs()
      .then((data) => {
        if (!cancelled) setSavedCount(data.total)
      })
      .catch(() => {
        if (!cancelled) setSavedCount(0)
      })

    const onFocus = () => {
      void cvsApi
        .savedJobs()
        .then((data) => {
          if (!cancelled) setSavedCount(data.total)
        })
        .catch(() => undefined)
    }
    window.addEventListener('focus', onFocus)
    return () => {
      cancelled = true
      window.removeEventListener('focus', onFocus)
    }
  }, [user?.id, user?.accountType])

  const openAccount = () => {
    if (!user) {
      onOpenAuth?.('login')
      return
    }
    if (user.accountType === 'CmsStaff') {
      navigate('/cms')
      return
    }
    if (user.accountType === 'Employer') {
      navigate('/tuyendung/tin-dang')
      return
    }
    navigate('/cv-cua-toi')
  }

  const openSaved = () => {
    if (!user) {
      onOpenAuth?.('login')
      return
    }
    if (user.accountType === 'Employer') {
      navigate('/tuyendung/ung-vien')
      return
    }
    navigate('/viec-lam?saved=1')
  }

  const isEmployer = user?.accountType === 'Employer'

  return (
    <div className="float-bar">
      <button
        className="float-btn"
        aria-label={isEmployer ? 'Ứng viên / CV' : 'Việc đã lưu'}
        title={isEmployer ? 'Ứng viên / CV' : 'Việc đã lưu'}
        onClick={openSaved}
      >
        <Heart size={20} />
        {!isEmployer ? (
          <span className="float-btn__badge">{savedCount > 9 ? '9+' : savedCount}</span>
        ) : null}
      </button>
      <button
        className="float-btn"
        aria-label={user ? (isEmployer ? 'Tin của tôi' : 'CV của tôi') : 'Đăng nhập'}
        title={user ? (isEmployer ? 'Tin của tôi' : 'CV của tôi') : 'Đăng nhập'}
        onClick={openAccount}
      >
        <User size={20} />
      </button>
      <a
        className="float-btn"
        href="https://t.me/cuakeng"
        target="_blank"
        rel="noreferrer"
        aria-label="Telegram @cuakeng"
        title="Chat Telegram @cuakeng"
      >
        <MessageSquare size={20} />
      </a>
      <a
        className="float-btn float-btn--support"
        href="tel:0904431385"
        aria-label="Hotline 0904431385"
        title="Gọi hotline 0904431385"
      >
        <Headphones size={20} />
      </a>
      <button
        type="button"
        className="float-btn"
        aria-label="Xuống cuối trang"
        title="Xuống cuối trang"
        onClick={() => {
          window.scrollTo({
            top: document.documentElement.scrollHeight,
            behavior: 'smooth',
          })
        }}
      >
        <ArrowDown size={20} />
      </button>
    </div>
  )
}
