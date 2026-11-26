import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { notificationsApi, type UserNotification } from '../lib/api'
import { useAuth } from '../lib/auth'

/** Banner cảnh báo CMS ngay sau khi login */
export default function NotificationBanner() {
  const { user } = useAuth()
  const [warns, setWarns] = useState<UserNotification[]>([])

  useEffect(() => {
    if (!user || user.accountType === 'CmsStaff') {
      setWarns([])
      return
    }
    let alive = true
    ;(async () => {
      try {
        const data = await notificationsApi.listMine()
        if (!alive) return
        setWarns(
          data.items.filter(
            (n) =>
              n.unread &&
              (n.eventType.startsWith('CMS_WARN') || n.eventType === 'CMS_ACCOUNT_STATUS' || n.eventType === 'NEW_APPLICATION'),
          ).slice(0, 3),
        )
      } catch {
        if (alive) setWarns([])
      }
    })()
    return () => {
      alive = false
    }
  }, [user])

  if (!warns.length) return null

  return (
    <div className="notif-banners">
      {warns.map((w) => (
        <div key={w.id} className={`notif-banner${w.eventType.startsWith('CMS_WARN') ? ' notif-banner--warn' : ''}`}>
          <div>
            <strong>{w.title}</strong>
            <p>{w.body}</p>
          </div>
          <button
            type="button"
            className="notif-banner__close"
            aria-label="Đóng"
            onClick={async () => {
              await notificationsApi.markRead(w.id)
              setWarns((list) => list.filter((x) => x.id !== w.id))
            }}
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  )
}
