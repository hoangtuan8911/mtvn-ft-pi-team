// Tab Trao đổi (chat nội bộ): nhóm "Tất cả tài khoản" + chat riêng 1-1 giữa các tài khoản.
// Dữ liệu: mục `conversations` ({threads, messages}); thông báo ghi vào mục `notifications`.
// Quyền: như bản cũ, mọi tài khoản ĐÃ ĐĂNG NHẬP đều dùng được (không theo perms.edit của khóa 'conversation').
// "@tên" trong tin nhắn = giao việc → người đó nhận thêm thông báo "Được giao việc".
// Xóa hội thoại cần MỌI thành viên bấm đồng ý (bỏ phiếu); bấm lại để hủy phiếu.
import { useEffect, useMemo, useRef, useState } from 'react'
import { MessagesSquare, Users, Search, ArrowLeft, Trash2, Undo2, Send, UserRound } from 'lucide-react'
import { Button, ViewOnlyNote, cx } from '../ui/ui.jsx'
import { normNotifications } from '../data/normalize.js'
import { useData } from '../data/DataContext.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { useNav } from '../lib/NavContext.jsx'
import { useT } from '../i18n/i18n.jsx'
import { fmtDateTime } from '../data/ids.js'
import {
  TEAM_ID, TEAM_TITLE, makeRoster, dmId, ensureTeam, openDm, voteMembers, makeMessage, addMessage,
  sendTargets, applyVote, unreadCount, markRead, addNotifs, colorFor,
} from '../lib/conversation.js'

function UnreadBadge({ n, light }) {
  if (!n) return null
  return (
    <span
      className={cx(
        'shrink-0 min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-extrabold leading-[18px] text-center',
        light ? 'bg-white text-red-600' : 'bg-red-500 text-white',
      )}
    >
      {n > 9 ? '9+' : n}
    </span>
  )
}

export default function Conversation() {
  const t = useT()
  const { data, save } = useData()
  const { sess, isAdmin, users } = useAuth()
  const { focus } = useNav()

  const meLogin = String(sess?.login || '').toLowerCase()
  const meLabel = sess?.name || sess?.login || 'user'
  const canUse = !!meLogin || isAdmin
  const roster = useMemo(() => makeRoster(users.list), [users])
  const logins = roster.map((u) => u.login)
  // Nhóm team luôn hiện; chỉ được ghi lên cloud khi có thao tác (gửi tin, mở chat riêng, bỏ phiếu).
  const conv = ensureTeam(data.conversations, logins)
  const notifs = data.notifications.items

  const [sel, setSel] = useState(TEAM_ID)
  const [mobileChat, setMobileChat] = useState(false) // điện thoại: false = danh sách, true = khung chat
  const [txt, setTxt] = useState('')
  const [q, setQ] = useState('')
  const [hint, setHint] = useState('')
  const listRef = useRef(null)
  const sending = useRef(false)

  const labelOf = (login) => roster.find((u) => u.login === String(login || '').toLowerCase())?.name || String(login || '')
  const titleOf = (th) => {
    if (!th) return 'Chat'
    if (th.id === TEAM_ID) return t(TEAM_TITLE)
    return labelOf(th.members.find((l) => l !== meLogin) || th.title)
  }
  // ghi theo dạng hàm để không đè thông báo vừa được tab khác thêm
  const saveNotifs = (fn) => save('notifications', (prev) => ({ items: fn(normNotifications(prev).items) }))

  function select(id) {
    setSel(id || TEAM_ID)
    setHint('')
    setMobileChat(true)
  }

  // Mở từ thông báo (chuông) → vào thẳng cuộc trò chuyện đó
  useEffect(() => {
    if (focus?.threadId) select(focus.threadId)
  }, [focus?.token]) // eslint-disable-line react-hooks/exhaustive-deps

  // Đang mở thread nào thì đánh dấu đã đọc thông báo của thread đó
  useEffect(() => {
    if (markRead(notifs, meLogin, meLabel, sel)) saveNotifs((items) => markRead(items, meLogin, meLabel, sel) || items)
  }, [sel, notifs]) // eslint-disable-line react-hooks/exhaustive-deps

  const cur = conv.threads.find((x) => x.id === sel)
  const msgs = conv.messages[sel] || []

  // Cuộn xuống tin mới nhất
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [sel, msgs.length, mobileChat])

  function startDm(u) {
    if (!meLogin) return
    const r = openDm(conv, meLogin, u.login, u.name)
    if (r.created) save('conversations', r.conv)
    select(r.id)
  }

  function send() {
    if (sending.current) return
    if (!meLogin) return setHint(t('Cần đăng nhập để gửi tin'))
    if (!cur) return setHint(t('Chọn hội thoại bên trái trước'))
    const text = txt.trim()
    if (!text) return setHint(t('Nhập nội dung rồi bấm Gửi'))
    sending.current = true
    setTxt('')
    setHint('')
    const msg = makeMessage(meLabel, meLogin, text, roster)
    save('conversations', addMessage(conv, cur.id, msg))
    const body = text.slice(0, 100)
    const title = cur.type === 'group' ? 'Tin nhắn nhóm' : 'Tin nhắn từ ' + meLabel
    const list = sendTargets(cur, logins, meLogin).map((to) => ({ to, title, body, threadId: cur.id }))
    if (msg.assignTo) list.push({ to: msg.assignTo, title: 'Được giao việc', body, threadId: cur.id })
    saveNotifs((items) => addNotifs(items, meLogin, list))
    setTimeout(() => (sending.current = false), 400)
  }

  function onKeyDown(ev) {
    if (ev.nativeEvent.isComposing || ev.keyCode === 229) return // đang gõ tiếng Việt (IME)
    if (ev.key === 'Enter' && !ev.shiftKey) {
      ev.preventDefault()
      send()
    }
  }

  function vote() {
    if (!meLogin) return setHint(t('Cần đăng nhập'))
    if (!cur) return setHint(t('Không tìm thấy hội thoại'))
    const members = voteMembers(cur, logins)
    const votes = cur.deleteVotes || {}
    const willDelete = !votes[meLogin] && members.every((m) => m === meLogin || votes[m])
    if (willDelete && !window.confirm(t('Bạn là người cuối cùng đồng ý — hội thoại và toàn bộ tin nhắn sẽ bị xóa. Tiếp tục?'))) return
    const r = applyVote(conv, cur.id, meLogin, logins)
    save('conversations', r.conv)
    const others = r.members.filter((m) => m !== meLogin)
    if (r.result === 'unvoted') return setHint(t('Đã hủy đồng ý xóa'))
    if (r.result === 'deleted') {
      const body = (cur.title || cur.id) + ' đã được xóa (đủ mọi người đồng ý)'
      saveNotifs((items) => addNotifs(items, meLogin, others.map((to) => ({ to, title: 'Hội thoại đã xóa', body, threadId: cur.id === TEAM_ID ? '' : cur.id }))))
      setSel(TEAM_ID)
      return setHint(t('Đã xóa hội thoại (đủ đồng ý)'))
    }
    const body = `${meLabel} đồng ý xóa "${cur.title || titleOf(cur)}" (${r.voted}/${r.total})`
    saveNotifs((items) => addNotifs(items, meLogin, others.map((to) => ({ to, title: 'Đề xuất xóa hội thoại', body, threadId: cur.id }))))
    setHint(t('Đã ghi nhận đồng ý xóa ({n}/{total}). Cần mọi người trong hội thoại đồng ý.', { n: r.voted, total: r.total }))
  }

  const others = roster.filter((u) => u.login !== meLogin)
  const qq = q.trim().toLowerCase()
  const shownOthers = others.filter((u) => !qq || u.login.includes(qq) || u.name.toLowerCase().includes(qq))
  const voteList = voteMembers(cur, logins)
  const votes = cur?.deleteVotes || {}
  const voteCount = voteList.filter((m) => votes[m]).length
  const iVoted = !!votes[meLogin]
  const teamUnread = unreadCount(notifs, meLogin, meLabel, TEAM_ID)

  return (
    <div className="space-y-2">
      <ViewOnlyNote show={!canUse}>{t('Đăng nhập để dùng Trao đổi')}</ViewOnlyNote>
      <div className="flex bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden h-[calc(100vh-190px)] min-h-[420px]">
        {/* ---- Danh sách hội thoại ---- */}
        <aside className={cx('w-full md:w-72 md:shrink-0 md:border-r border-slate-200 bg-slate-50 flex-col', mobileChat ? 'hidden md:flex' : 'flex')}>
          <div className="px-3 py-2.5 border-b border-slate-200 bg-white">
            <div className="flex items-center gap-2 font-semibold text-sm text-slate-800">
              <MessagesSquare size={16} className="text-brand-600" />
              {t('Trao đổi')}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">{t('Enter gửi · Shift+Enter xuống dòng · số đỏ = tin chưa đọc')}</div>
          </div>
          <div className="p-2 relative">
            <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="w-full h-8 pl-7 pr-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-200" placeholder={t('Tìm tài khoản…')} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>

          <div className="px-3 text-[10px] font-semibold tracking-wide text-slate-400 mb-1">{t('NHÓM')}</div>
          <button
            type="button"
            onClick={() => select(TEAM_ID)}
            className={cx(
              'mx-2 mb-3 px-2.5 py-2 rounded-lg text-xs font-semibold border flex items-center gap-2 text-left',
              sel === TEAM_ID ? 'bg-brand-600 text-white border-brand-600' : 'bg-white hover:bg-brand-50 border-slate-200 text-slate-700',
            )}
          >
            <Users size={15} className="shrink-0" />
            <span className="flex-1 truncate">
              {t(TEAM_TITLE)} ({roster.length})
            </span>
            <UnreadBadge n={teamUnread} light={sel === TEAM_ID} />
          </button>

          <div className="px-3 text-[10px] font-semibold tracking-wide text-slate-400 mb-1">{t('CHAT RIÊNG')}</div>
          <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-1">
            {shownOthers.length ? (
              shownOthers.map((u) => {
                const id = dmId(meLogin, u.login)
                return (
                  <button
                    key={u.login}
                    type="button"
                    onClick={() => startDm(u)}
                    disabled={!meLogin}
                    className={cx(
                      'w-full px-2.5 py-2 rounded-lg text-xs border flex items-center gap-2 text-left disabled:opacity-60',
                      sel === id ? 'bg-brand-50 text-brand-800 border-brand-200' : 'bg-white hover:bg-slate-100 border-transparent text-slate-700',
                    )}
                  >
                    <UserRound size={15} className="shrink-0 text-slate-400" />
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold truncate">{u.name}</span>
                      <span className="block text-[10px] text-slate-400 truncate">@{u.login}</span>
                    </span>
                    <UnreadBadge n={unreadCount(notifs, meLogin, meLabel, id)} />
                  </button>
                )
              })
            ) : (
              <div className="px-2 text-[11px] text-slate-400">
                {roster.length <= 1 ? t('Chưa có tài khoản khác — tạo thêm user trong Cài đặt') : t('Không khớp tìm kiếm')}
              </div>
            )}
          </div>
        </aside>

        {/* ---- Khung chat ---- */}
        <section className={cx('flex-1 min-w-0 flex-col', mobileChat ? 'flex' : 'hidden md:flex')}>
          <div className="px-3 py-2 border-b border-slate-200 bg-white flex items-start gap-2">
            <button type="button" onClick={() => setMobileChat(false)} className="md:hidden p-1.5 -ml-1 rounded-md text-slate-600 hover:bg-slate-100" aria-label={t('Quay lại')}>
              <ArrowLeft size={18} />
            </button>
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-sm text-slate-800 truncate">{titleOf(cur)}</div>
              <div className="text-[11px] text-slate-500">
                {sel === TEAM_ID ? t('Tin nhắn hiện với mọi tài khoản đã đăng nhập') : t('Hội thoại riêng 1-1')}
              </div>
              {voteCount > 0 && (
                <div className="text-[11px] text-amber-700 font-medium mt-1">
                  {t('Đề xuất xóa: {n}/{total} đã đồng ý', { n: voteCount, total: Math.max(voteList.length, 1) })}
                  {iVoted && ' ' + t('(bạn đã đồng ý — bấm lại để hủy)')}
                </div>
              )}
            </div>
            {meLogin && cur && (
              <Button size="sm" variant={iVoted ? 'danger' : 'secondary'} icon={iVoted ? Undo2 : Trash2} onClick={vote}>
                {iVoted ? t('Hủy đồng ý xóa') : t('Xóa hội thoại')}
              </Button>
            )}
          </div>

          <div ref={listRef} className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-100">
            {msgs.length ? (
              msgs.map((m) => {
                const key = String(m.byLogin || '').toLowerCase() || String(m.by || '')
                const mine = key === meLogin || m.by === meLabel
                const col = colorFor([key, m.by, m.byLogin].filter(Boolean).join(' ') || meLabel)
                return (
                  <div key={m.id} className={cx('max-w-[85%] flex flex-col', mine ? 'ml-auto items-end' : 'items-start')}>
                    <div className="text-[11px] font-bold mb-1" style={{ color: col.fg }}>
                      {m.by || m.byLogin || '?'}
                    </div>
                    <div
                      className="rounded-xl px-3 py-2 text-[13px] leading-snug whitespace-pre-wrap break-words shadow-sm border"
                      style={{ background: col.bg, color: col.fg, borderColor: col.bd }}
                    >
                      {m.text}
                    </div>
                    {m.assignTo && <div className="text-[10px] text-amber-700 font-medium mt-0.5">→ {labelOf(m.assignTo)}</div>}
                    <div className="text-[10px] text-slate-400 mt-1">{fmtDateTime(m.at)}</div>
                  </div>
                )
              })
            ) : (
              <div className="text-xs text-slate-400 p-4 text-center">{t('Chưa có tin nhắn. Gõ bên dưới · Enter để gửi · Shift+Enter xuống dòng.')}</div>
            )}
          </div>

          <div className="border-t border-slate-200 p-2 bg-white">
            {hint && <div className="text-[11px] text-amber-700 mb-1">{hint}</div>}
            {meLogin ? (
              <div className="flex gap-2 items-end">
                <textarea
                  className="flex-1 border border-slate-300 rounded-lg px-2.5 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-brand-200 focus:border-brand-500"
                  rows={2}
                  placeholder={t('Nhập tin nhắn… Enter gửi · Shift+Enter xuống dòng · @tên để giao việc')}
                  value={txt}
                  onChange={(e) => setTxt(e.target.value)}
                  onKeyDown={onKeyDown}
                />
                <Button variant="primary" icon={Send} onClick={send} className="h-[46px]">
                  {t('Gửi')}
                </Button>
              </div>
            ) : (
              <div className="text-xs text-slate-500 p-2">{t('Đăng nhập để gửi tin nhắn.')}</div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
