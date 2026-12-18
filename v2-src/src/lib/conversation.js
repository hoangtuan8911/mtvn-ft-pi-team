// Logic thuần cho tab Trao đổi (chat). Giữ đúng cấu trúc cũ:
//   conversations = { threads: [{id,type,title,members,lastText,lastAt,lastBy,deleteVotes}], messages: { threadId: [msg] } }
//   msg = { id, by, byLogin, text, at, assignTo }
// Không import normalize.js để chạy được bằng node --test.
import { newId, nowIso } from '../data/ids.js'

export const TEAM_ID = 'team'
export const TEAM_TITLE = 'Tất cả tài khoản'

const lower = (s) => String(s || '').toLowerCase()

/** Danh sách tài khoản gọn: {login, name, role} */
export function makeRoster(list) {
  return (Array.isArray(list) ? list : [])
    .map((u) => ({
      login: lower(u.login),
      name: String(u.name || u.login || '').trim() || String(u.login || ''),
      role: u.role || 'user',
    }))
    .filter((u) => u.login)
}

/** id cuộc chat riêng: dm_<login nhỏ>__<login lớn> */
export const dmId = (a, b) => 'dm_' + [lower(a), lower(b)].sort().join('__')

const teamThread = (logins) => ({
  id: TEAM_ID, type: 'group', title: TEAM_TITLE, members: logins.slice(),
  lastText: '', lastAt: '', lastBy: '', deleteVotes: {},
})

/** Luôn có nhóm "Tất cả tài khoản" ở đầu, thành viên = mọi tài khoản. */
export function ensureTeam(conv, logins) {
  const threads = conv.threads || []
  if (!threads.some((x) => x.id === TEAM_ID))
    return { threads: [teamThread(logins), ...threads], messages: conv.messages || {} }
  return {
    threads: threads.map((x) => (x.id === TEAM_ID ? { ...x, members: logins.slice(), title: x.title || TEAM_TITLE } : x)),
    messages: conv.messages || {},
  }
}

/** Mở (hoặc tạo) chat riêng với otherLogin. Trả về { conv, id, created } */
export function openDm(conv, me, other, otherName) {
  const id = dmId(me, other)
  if (conv.threads.some((x) => x.id === id)) return { conv, id, created: false }
  const th = { id, type: 'dm', title: otherName || other, members: [me, other], lastText: '', lastAt: '', lastBy: '', deleteVotes: {} }
  return { conv: { threads: [th, ...conv.threads], messages: conv.messages }, id, created: true }
}

/** Thành viên tính phiếu xóa: nhóm team = mọi tài khoản, còn lại = members của thread. */
export function voteMembers(thread, logins) {
  if (!thread) return []
  if (thread.id === TEAM_ID) return logins.slice()
  const m = thread.members && thread.members.length ? thread.members : logins
  return m.map(lower)
}

/**
 * Tìm người được giao việc qua "@tên".
 * Bản cũ lấy hết phần sau @ (kể cả khoảng trắng) nên "@nick làm giúp" không khớp ai.
 * Ở đây thử từ dài nhất đến ngắn nhất (theo từng từ), khớp login/tên rồi mới đến "tên chứa".
 */
export function findAssignee(text, roster) {
  const m = String(text || '').match(/@([\w.\-\s]+)/)
  if (!m) return ''
  const words = m[1].trim().toLowerCase().split(/\s+/).filter(Boolean)
  for (let n = words.length; n > 0; n--) {
    const name = words.slice(0, n).join(' ')
    const hit =
      roster.find((u) => u.login === name || u.name.toLowerCase() === name) ||
      roster.find((u) => u.name.toLowerCase().indexOf(name) >= 0)
    if (hit) return hit.login
  }
  return ''
}

/** Thêm tin nhắn vào thread, cập nhật lastText/lastAt/lastBy. */
export function addMessage(conv, threadId, msg) {
  const threads = conv.threads.map((th) =>
    th.id === threadId ? { ...th, lastText: msg.text.slice(0, 80), lastAt: msg.at, lastBy: msg.by } : th,
  )
  return { threads, messages: { ...conv.messages, [threadId]: [...(conv.messages[threadId] || []), msg] } }
}

export function makeMessage(meLabel, meLogin, text, roster) {
  return { id: newId('cv'), by: meLabel, byLogin: meLogin, text, at: nowIso(), assignTo: findAssignee(text, roster) }
}

/** Người nhận thông báo khi gửi tin: nhóm = mọi tài khoản khác; riêng = thành viên còn lại. */
export function sendTargets(thread, logins, me) {
  const list = thread.type === 'group' ? logins : thread.members || []
  return list.filter((l) => l !== me)
}

/**
 * Bấm "Xóa hội thoại" / "Hủy đồng ý xóa".
 * Trả về { conv, result: 'unvoted' | 'voted' | 'deleted', voted, total, members }.
 * Đủ mọi thành viên đồng ý → xóa thread và tin nhắn (team thì tạo lại nhóm trống).
 */
export function applyVote(conv, threadId, me, logins) {
  const cur = conv.threads.find((x) => x.id === threadId)
  const members = voteMembers(cur, logins)
  const votes = { ...(cur.deleteVotes || {}) }
  const setVotes = (v) => conv.threads.map((th) => (th.id === threadId ? { ...th, deleteVotes: v } : th))
  if (votes[me]) {
    delete votes[me]
    return { conv: { threads: setVotes(votes), messages: conv.messages }, result: 'unvoted', voted: 0, total: members.length, members }
  }
  votes[me] = true
  const voted = members.filter((m) => votes[m]).length
  if (members.length > 0 && voted === members.length) {
    let threads = conv.threads.filter((th) => th.id !== threadId)
    if (threadId === TEAM_ID) threads = [teamThread(logins), ...threads]
    return { conv: { threads, messages: { ...conv.messages, [threadId]: [] } }, result: 'deleted', voted, total: members.length, members }
  }
  return { conv: { threads: setVotes(votes), messages: conv.messages }, result: 'voted', voted, total: members.length, members }
}

/* ---------- Thông báo (mục notifications) ---------- */
const isMine = (n, me, meLabel) => {
  const to = lower(n.to)
  return !to || to === me || n.to === meLabel
}

export function unreadCount(items, me, meLabel, threadId) {
  if (!threadId || !me) return 0
  return items.filter((n) => !n.read && isMine(n, me, meLabel) && n.threadId === threadId).length
}

/** Đánh dấu đã đọc thông báo của thread. Không có gì đổi → null. */
export function markRead(items, me, meLabel, threadId) {
  if (!threadId || !me) return null
  let changed = false
  const next = items.map((n) => {
    if (!n.read && isMine(n, me, meLabel) && n.threadId === threadId) {
      changed = true
      return { ...n, read: true }
    }
    return n
  })
  return changed ? next : null
}

/**
 * Tạo các thông báo chat (dạng giống pushNotif bản cũ) và chèn lên đầu, giữ 200.
 * list = [{ to, title, body, threadId }]. Gom một lần ghi để không bị ghi đè lẫn nhau.
 */
export function addNotifs(items, from, list) {
  const fresh = list
    .filter((x) => x.to && x.to !== from)
    .map((x) => ({
      id: newId('cv'), to: x.to, from, title: x.title, body: x.body, tab: 'conversation',
      threadId: x.threadId || '', jobId: '', odKey: '', at: nowIso(), read: false,
    }))
  return [...fresh, ...items].slice(0, 200)
}

/* ---------- Màu bong bóng chat theo người gửi ---------- */
const PALETTE = [
  { bg: '#dbeafe', fg: '#1e3a8a', bd: '#93c5fd' },
  { bg: '#dcfce7', fg: '#14532d', bd: '#86efac' },
  { bg: '#ffedd5', fg: '#9a3412', bd: '#fdba74' },
  { bg: '#fce7f3', fg: '#9d174d', bd: '#f9a8d4' },
  { bg: '#e0e7ff', fg: '#3730a3', bd: '#a5b4fc' },
  { bg: '#fef9c3', fg: '#854d0e', bd: '#fde047' },
  { bg: '#ccfbf1', fg: '#115e59', bd: '#5eead4' },
  { bg: '#ede9fe', fg: '#5b21b6', bd: '#c4b5fd' },
  { bg: '#fee2e2', fg: '#991b1b', bd: '#fca5a5' },
  { bg: '#e2e8f0', fg: '#1e293b', bd: '#94a3b8' },
]
/** Màu cố định theo tên; anh Nick luôn màu xanh dương (như bản cũ). */
export function colorFor(key) {
  const s = lower(key || 'anon').trim()
  const compact = s.replace(/[\s._-]+/g, '')
  if (
    compact.includes('nicklai') || (s.includes('nick') && s.includes('lai')) ||
    s.includes('lại hoàng tuấn') || s.includes('lai hoang tuan') || compact === 'hoangtuan8911'
  )
    return PALETTE[0]
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return PALETTE[h % PALETTE.length]
}
