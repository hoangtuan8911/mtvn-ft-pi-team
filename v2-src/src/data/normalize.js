// Các hàm chuẩn hóa dữ liệu — viết lại từ bản cũ, giữ đúng cấu trúc trên cloud.
import { newId, nowIso } from './ids.js'
import defaults from './defaults.json' with { type: 'json' }

export const DEFAULT_MEMBERS = ['Nick Lai', 'Ace Nguyen', 'Ben Pham', 'Triton Vo', 'David Phu']
export const DEFAULT_SKILLS = defaults.skills
export const DEFAULT_ATT_ITEMS = defaults.attItems
export const LEVELS = ['Basic', 'Advance', 'Expert']
export const SBU_COLORS = { 'Metal Detector': '#3b82f6', Checkweigher: '#10b981', 'X-ray': '#8b5cf6', TNL: '#f59e0b' }
export const sbuColor = (sbu) => SBU_COLORS[sbu] || '#6b7280'
export const ATT_GROUPS = [
  { id: 'cm', label: 'Chuyên môn' },
  { id: 'gt', label: 'Giao tiếp' },
  { id: 'kl', label: 'Kỷ luật' },
]

/* ---------- Quyền theo tab ---------- */
export const PERM_KEYS = [
  { id: 'dashboard', label: 'Tổng quan / Dashboard' },
  { id: 'assess', label: 'Assess / Chấm điểm' },
  { id: 'suggest', label: 'Suggest / Gợi ý' },
  { id: 'heatmap', label: 'Heatmap' },
  { id: 'progress', label: 'Tiến độ (xóa session)' },
  { id: 'pdca', label: 'PDCA' },
  { id: 'kpi', label: 'KPI' },
  { id: 'jobnote', label: 'Job Note' },
  { id: 'issues', label: 'Issues' },
  { id: 'pending', label: 'Pending Job' },
  { id: 'sharepoint', label: 'Sharepoint Job' },
  { id: 'conversation', label: 'Conversation / Chat' },
]
// id tab trong app → khóa quyền
export const TAB_PERM = {
  dashboard: 'dashboard', assess: 'assess', suggest: 'suggest', heatmap: 'heatmap', progress: 'progress',
  actions: 'pdca', kpi: 'kpi', jobnote: 'jobnote', issues: 'issues', pendingjobs: 'pending',
  sharepoint: 'sharepoint', conversation: 'conversation',
}

function permEntry(v) {
  if (v && typeof v === 'object' && ('show' in v || 'edit' in v)) return { show: v.show !== false, edit: !!v.edit }
  if (v === true) return { show: true, edit: true }
  return { show: true, edit: false }
}
export function normPerms(p) {
  const o = {}
  PERM_KEYS.forEach((k) => (o[k.id] = permEntry(p && p[k.id])))
  return o
}

function userList(raw) {
  if (Array.isArray(raw)) return raw
  if (raw && Array.isArray(raw.list)) return raw.list
  if (raw && raw.list && typeof raw.list === 'object') return Object.values(raw.list)
  if (raw && typeof raw === 'object') {
    const vals = Object.values(raw).filter((u) => u && typeof u === 'object' && u.login)
    if (vals.length) return vals
  }
  return []
}
/** app_users: {list:[{id,login,name,pw,role,perms}], rev} */
export function normUsers(raw) {
  const d = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  return {
    list: userList(raw)
      .map((u) => ({
        ...u, // giữ các trường khác của bản cũ
        id: u.id || newId('u'),
        login: String(u.login || '').trim().toLowerCase(),
        name: String(u.name || u.login || '').trim(),
        pw: u.pw || '',
        role: u.role === 'admin' ? 'admin' : 'user',
        perms: normPerms(u.perms),
      }))
      .filter((u) => u.login),
    rev: Number(d.rev) || 0,
  }
}

/* ---------- Attitude ---------- */
export function normAttItems(list) {
  const by = {}
  ;(Array.isArray(list) ? list : []).forEach((e) => e && e.id && (by[e.id] = e))
  const base = DEFAULT_ATT_ITEMS.map((d) => {
    const c = by[d.id] || {}
    return { id: d.id, group: c.group || d.group, label: c.label || d.label, desc: c.desc != null ? c.desc : d.desc }
  })
  // Mục thêm mới (vd tiêu chí Kỷ luật thêm trong Chấm nhanh): giữ lại sau bộ mặc định
  const own = new Set(DEFAULT_ATT_ITEMS.map((d) => d.id))
  const extra = Object.values(by)
    .filter((c) => !own.has(c.id))
    .map((c) => ({ id: c.id, group: c.group || 'kl', label: c.label || c.id, desc: c.desc || '' }))
  return [...base, ...extra]
}

/* ---------- Skill tree ---------- */
export const skillKey = (sbu, lvl, cat, item) => `${sbu}||${lvl}||${cat}||${item}`
/** Trải cây skill thành danh sách {sbu,lvl,cat,cat2,item,key,comm}; comm = gắn nhãn Giao tiếp (cfg.skillComm) */
export function flattenSkills(skills, skillCat2 = {}, skillComm = {}) {
  return Object.entries(skills || {}).flatMap(([sbu, levels]) =>
    Object.entries(levels || {}).flatMap(([lvl, cats]) =>
      Object.entries(cats || {}).flatMap(([cat, items]) =>
        (Array.isArray(items) ? items : []).map((item) => {
          const key = skillKey(sbu, lvl, cat, item)
          return { sbu, lvl, cat, cat2: skillCat2[key] || '', item, key, comm: !!skillComm[key] }
        }),
      ),
    ),
  )
}

/* ---------- Session / điểm ---------- */
const JOB_COL_RE =
  /so number|eu account|assigned|job description|planned start|province|district|division|created by|numberofdevices|sap id|internal notes|scheduling notes|workorder description|technician|service territory|work type|sub work type|problem description|account name/i

/** Bản cũ từng bị import nhầm file job vào session — các session này bị bỏ qua. */
export function sessLooksJob(scOrSess) {
  let mems = []
  if (Array.isArray(scOrSess && scOrSess.members)) mems = scOrSess.members
  else if (scOrSess && typeof scOrSess === 'object') mems = Object.keys(scOrSess)
  return mems.some((m) => JOB_COL_RE.test(String(m || '')))
}

export function sessHasScores(sc) {
  if (!sc || typeof sc !== 'object' || sessLooksJob(sc)) return false
  return Object.values(sc).some(
    (mem) => mem && typeof mem === 'object' && Object.values(mem).some((v) => v != null && v !== '' && !isNaN(Number(v))),
  )
}

/** Session mới nhất có điểm (ưu tiên preferId nếu có điểm). */
export function bestSession(sessions, scores, preferId) {
  if (preferId) {
    const hit = (sessions || []).find((s) => s.id === preferId)
    if (hit && sessHasScores(scores && scores[hit.id])) return hit
  }
  const list = [...(sessions || [])].sort(
    (a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.id).localeCompare(String(b.id)),
  )
  for (let i = list.length - 1; i >= 0; i--) if (sessHasScores(scores && scores[list[i].id])) return list[i]
  return list.length ? list[list.length - 1] : null
}

export function avg(values) {
  const t = values.filter((e) => e != null && e !== '' && !isNaN(Number(e)))
  return t.length ? t.reduce((s, x) => s + Number(x), 0) / t.length : null
}

export function cleanSessions(raw) {
  const t = (Array.isArray(raw) ? raw : Object.values(raw || {})).filter(
    (x) => x && !sessLooksJob(x) && !/report\d+/i.test(String(x.label || '')),
  )
  return t
}

export function cleanScores(raw) {
  const out = { ...(raw || {}) }
  Object.keys(out).forEach((sid) => {
    if (sessLooksJob(out[sid]) || (!sessHasScores(out[sid]) && Object.keys(out[sid] || {}).some((m) => JOB_COL_RE.test(m))))
      delete out[sid]
  })
  return out
}

/* ---------- Chat / thông báo ---------- */
export function normConversations(raw) {
  const d = raw && typeof raw === 'object' ? raw : {}
  const threads = Array.isArray(d.threads) ? d.threads : []
  const messages = d.messages && typeof d.messages === 'object' ? d.messages : {}
  const outMsg = {}
  Object.keys(messages).forEach((k) => {
    let arr = messages[k]
    if (!Array.isArray(arr) && arr && typeof arr === 'object')
      arr = Object.keys(arr).sort((a, b) => Number(a) - Number(b)).map((i) => arr[i])
    if (!Array.isArray(arr)) arr = []
    const seen = {}
    outMsg[k] = arr
      .map((m) => {
        if (m == null || typeof m !== 'object') return null
        const id = m.id || `m_${m.at || ''}_${m.byLogin || m.by || ''}_${String(m.text || '').slice(0, 40)}`
        if (seen[id]) return null
        seen[id] = 1
        return {
          ...m,
          id,
          by: m.by || '',
          byLogin: m.byLogin ? String(m.byLogin).toLowerCase() : '',
          text: String(m.text || ''),
          at: m.at || nowIso(),
          assignTo: m.assignTo || '',
        }
      })
      .filter(Boolean)
  })
  return {
    threads: threads.map((t) => {
      const votes = {}
      if (t.deleteVotes && typeof t.deleteVotes === 'object')
        Object.keys(t.deleteVotes).forEach((k) => t.deleteVotes[k] && (votes[String(k).toLowerCase()] = true))
      return {
        ...t,
        id: t.id || newId('cv'),
        type: t.type === 'dm' ? 'dm' : 'group',
        title: t.title || 'Chat',
        members: Array.isArray(t.members) ? t.members.map(String) : [],
        lastText: t.lastText || '',
        lastAt: t.lastAt || '',
        lastBy: t.lastBy || '',
        deleteVotes: votes,
      }
    }),
    messages: outMsg,
  }
}

export function normNotifications(raw) {
  const d = raw && typeof raw === 'object' ? raw : {}
  const items = Array.isArray(d.items) ? d.items : Array.isArray(d) ? d : []
  return {
    items: items.map((n) => ({
      ...n,
      id: n.id || newId('cv'),
      to: String(n.to || ''),
      from: String(n.from || ''),
      title: String(n.title || ''),
      body: String(n.body || ''),
      tab: n.tab || 'conversation',
      threadId: n.threadId || '',
      jobId: n.jobId || '',
      odKey: n.odKey || '',
      at: n.at || nowIso(),
      read: !!n.read,
    })),
  }
}

export const DEFAULT_ISSUES = {
  version: 2,
  settings: {
    case_types: ['Inbound Call', 'Customer Support', 'Other'],
    activity_types: ['Remote Support', 'Onsite', 'Depot', 'Email to factory', 'Follow', 'Other'],
  },
  customers: {},
}
