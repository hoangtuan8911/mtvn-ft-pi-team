import { useEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { useData } from '../data/DataContext.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { useNav } from '../lib/NavContext.jsx'
import { normNotifications } from '../data/normalize.js'
import { fmtDateTime } from '../data/ids.js'
import { useT } from '../i18n/i18n.jsx'

/** Tìm mã WO trong thông báo để mở thẳng job tương ứng (như bản cũ). */
function targetOf(n) {
  const blob = `${n.title || ''} ${n.body || ''}`
  let wo = ''
  const m = blob.match(/\bWO\s*([A-Za-z0-9\-/]+)/i)
  if (m) wo = m[1].trim()
  if (!wo) {
    const m2 = blob.match(/\b(\d{6,})\b/)
    if (m2) wo = m2[1]
  }
  const jobId = String(n.jobId || '').trim() || wo
  if (jobId) return { tab: 'pendingjobs', focus: { jobId, wo } }
  if (n.threadId) return { tab: 'conversation', focus: { threadId: n.threadId } }
  return { tab: n.tab || 'conversation', focus: null }
}

export default function NotifBell() {
  const t = useT()
  const { data, save } = useData()
  const { sess } = useAuth()
  const { go } = useNav()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])
  if (!sess) return null
  const me = sess.login.toLowerCase()
  const all = normNotifications(data.notifications).items
  const mine = all
    .filter((n) => !n.to || n.to.toLowerCase() === me || n.to === (sess.name || sess.login))
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
  const unread = mine.filter((n) => !n.read).length

  const markRead = (ids) => save('notifications', { items: all.map((n) => (ids.has(n.id) ? { ...n, read: true } : n)) })
  const openOne = (n) => {
    markRead(new Set([n.id]))
    setOpen(false)
    const { tab, focus } = targetOf(n)
    go(tab, focus)
  }

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen(!open)} title={t('Thông báo')} className="relative p-2 rounded-full hover:bg-slate-100 text-slate-600">
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] leading-4 text-center font-bold">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-[420px] max-w-[92vw] max-h-[70vh] overflow-auto bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-2">
          <div className="flex items-center px-2 py-1 mb-1">
            <b className="text-sm text-slate-800">{t('Thông báo')}</b>
            {unread > 0 && (
              <button type="button" className="ml-auto text-xs text-brand-600 font-medium" onClick={() => markRead(new Set(mine.map((n) => n.id)))}>
                {t('Đánh dấu đã đọc')}
              </button>
            )}
          </div>
          {!mine.length && <div className="text-sm text-slate-400 text-center py-6">{t('Chưa có thông báo')}</div>}
          {mine.slice(0, 40).map((n) => (
            <button
              type="button"
              key={n.id}
              onClick={() => openOne(n)}
              className={'block w-full text-left px-3 py-2 rounded-lg mb-1 border ' + (n.read ? 'border-slate-100 bg-white' : 'border-amber-200 bg-amber-50')}
            >
              <div className="text-sm font-semibold text-slate-800">{n.title || t('Thông báo')}</div>
              <div className="text-xs text-slate-600 line-clamp-2">{n.body}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{fmtDateTime(n.at)}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
