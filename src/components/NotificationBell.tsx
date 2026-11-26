import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { ApiError, notificationsApi, type UserNotification } from '../lib/api'
import { useAuth } from '../lib/auth'

export default function NotificationBell() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<UserNotification[]>([])
  const [unread, setUnread] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const boxRef = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    if (!user) return
    try {
      const data = await notificationsApi.listMine()
      setItems(data.items)
      setUnread(data.unreadCount)
      setError('')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không tải được thông báo')
    }
  }, [user])

  useEffect(() => {
    void load()
    if (!user) return
    const t = window.setInterval(() => void load(), 30000)
    return () => window.clearInterval(t)
  }, [user, load])

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  if (!user || user.accountType === 'CmsStaff') return null

  const markOne = async (id: string) => {
    setBusy(true)
    try {
      await notificationsApi.markRead(id)
      await load()
    } finally {
      setBusy(false)
    }
  }

  const markAll = async () => {
    setBusy(true)
    try {
      await notificationsApi.markAllRead()
      await load()
    } finally {
      setBusy(false)
    }
  }

  const openItem = async (n: UserNotification) => {
    if (n.unread) void markOne(n.id)
    setOpen(false)
    if (user.accountType === 'Employer' && n.eventType === 'NEW_APPLICATION') {
      navigate(n.refId ? `/tuyendung/ung-vien?app=${encodeURIComponent(n.refId)}` : '/tuyendung/ung-vien')
      return
    }
    if (user.accountType === 'Candidate' && n.eventType === 'APPLICATION_SUBMITTED') {
      navigate('/viec-da-ung-tuyen')
    }
  }

  return (
    <div className="notif-bell" ref={boxRef}>
      <button
        type="button"
        className="notif-bell__btn"
        aria-label="Thông báo"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v)
          if (!open) void load()
        }}
      >
        <Bell size={18} />
        {unread > 0 ? <span className="notif-bell__badge">{unread > 9 ? '9+' : unread}</span> : null}
      </button>

      {open && (
        <div className="notif-panel">
          <div className="notif-panel__head">
            <strong>Thông báo</strong>
            {unread > 0 ? (
              <button type="button" className="notif-panel__link" disabled={busy} onClick={() => void markAll()}>
                Đánh dấu đã đọc
              </button>
            ) : null}
          </div>
          {error ? <div className="notif-panel__empty">{error}</div> : null}
          {!error && items.length === 0 ? (
            <div className="notif-panel__empty">Chưa có thông báo.</div>
          ) : (
            <ul className="notif-panel__list">
              {items.slice(0, 20).map((n) => (
                <li key={n.id} className={`notif-item${n.unread ? ' is-unread' : ''}`}>
                  <button type="button" className="notif-item__btn" onClick={() => void openItem(n)}>
                    <div className="notif-item__title">{n.title}</div>
                    <div className="notif-item__body">{n.body}</div>
                    <div className="notif-item__time">
                      {new Date(n.createdAt).toLocaleString('vi-VN')}
                      {user.accountType === 'Employer' && n.eventType === 'NEW_APPLICATION'
                        ? ' · Xem CV'
                        : ''}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
