// Gửi thông báo cho người khác (giống mt4NotifyModule / mt4NotifyAccess bản cũ).
import { useCallback } from 'react'
import { useData } from '../data/DataContext.jsx'
import { useAuth } from './AuthContext.jsx'
import { userCanAccess } from './auth.js'
import { normNotifications } from '../data/normalize.js'
import { newId, nowIso } from '../data/ids.js'

export function useNotify() {
  const { save } = useData()
  const { sess, users, profiles } = useAuth()

  /** Báo cho mọi tài khoản xem được mục permKey (trừ chính mình). from='system' khi gọi kiểu access. */
  const notify = useCallback(
    (permKey, tab, title, body, extra = {}) => {
      const from = extra.system ? 'system' : String((sess && sess.login) || '').toLowerCase()
      if (!permKey || (!from && !extra.system)) return
      const odKey = extra.odKey ? String(extra.odKey) : ''
      const add = []
      users.list.forEach((u) => {
        const to = String(u.login || '').toLowerCase()
        if (!to || (!extra.system && to === from) || !userCanAccess(u, permKey, profiles)) return
        add.push({
          id: newId('cv'),
          to,
          from,
          title: String(title || 'Cập nhật'),
          body: String(body || '').slice(0, 180),
          tab: tab || '',
          threadId: extra.threadId || '',
          jobId: extra.jobId || '',
          odKey,
          at: nowIso(),
          read: false,
        })
      })
      if (!add.length) return
      save('notifications', (prev) => {
        const items = normNotifications(prev).items
        const fresh = odKey ? add.filter((a) => !items.some((n) => n.odKey === odKey && String(n.to).toLowerCase() === a.to)) : add
        return fresh.length ? { items: [...fresh.reverse(), ...items].slice(0, 200) } : prev
      })
    },
    [users, profiles, sess, save],
  )

  /** Gửi cho một danh sách login cụ thể (chat). */
  const notifyLogins = useCallback(
    (logins, n) => {
      const from = String((sess && sess.login) || '').toLowerCase()
      const add = logins
        .map((l) => String(l).toLowerCase())
        .filter((l) => l && l !== from)
        .map((to) => ({ id: newId('cv'), to, from, read: false, at: nowIso(), jobId: '', odKey: '', threadId: '', tab: 'conversation', ...n }))
      if (!add.length) return
      save('notifications', (prev) => ({ items: [...add.reverse(), ...normNotifications(prev).items].slice(0, 200) }))
    },
    [sess, save],
  )

  return { notify, notifyLogins }
}
