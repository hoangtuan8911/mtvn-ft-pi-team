// Danh sách các mục dữ liệu trên Firebase và cách chuẩn hóa từng mục khi đọc vào.
import {
  DEFAULT_MEMBERS, DEFAULT_SKILLS, DEFAULT_ISSUES, normAttItems, normUsers, normProfiles, normConversations,
  normNotifications, cleanSessions, cleanScores, sessLooksJob,
} from './normalize.js'

const arr = (v) => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : [])

function normCfg(v) {
  const c = v && typeof v === 'object' ? v : {}
  return {
    ...c, // giữ các trường khác của bản cũ
    members: arr(c.members).length ? arr(c.members).filter((m) => !sessLooksJob({ members: [m] })) : DEFAULT_MEMBERS,
    skills: c.skills && Object.keys(c.skills).length ? c.skills : DEFAULT_SKILLS,
    skillCat2: c.skillCat2 && typeof c.skillCat2 === 'object' ? c.skillCat2 : {},
    skillComm: c.skillComm && typeof c.skillComm === 'object' ? c.skillComm : {}, // { "SBU||Lvl||Cat||skill": true } = skill Giao tiếp
    attItems: normAttItems(c.attItems),
  }
}

/** path trên Firebase → { norm(raw) } ; raw null nghĩa là chưa có dữ liệu */
export const COLLECTIONS = {
  cfg: { norm: normCfg },
  sessions: { norm: (v) => cleanSessions(v) },
  scores: { norm: (v) => cleanScores(v && typeof v === 'object' ? v : {}) },
  actions: { norm: arr },
  jobnotes: { norm: arr },
  projects: { norm: arr },
  kpis: { norm: arr },
  issues: { norm: (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : DEFAULT_ISSUES) },
  pending_jobs: { norm: (v) => (Array.isArray(v) ? { jobs: v } : v && typeof v === 'object' ? v : { jobs: [] }) },
  sharepoint_jobs: {
    norm: (v) => (Array.isArray(v) ? { jobs: v, iqyUrl: '' } : v && typeof v === 'object' ? v : { jobs: [], iqyUrl: '' }),
  },
  conversations: { norm: normConversations },
  notifications: { norm: normNotifications },
  app_users: { norm: (v) => normUsers(v || { list: [] }) },
  profiles: { norm: (v) => normProfiles(v || { list: [] }) },
  quan_sat: { norm: (v) => ({ obs: v && Array.isArray(v.obs) ? v.obs : [] }) },
  // Điểm khôi phục Pending Job (bản cũ lưu kèm). Giữ nguyên dạng thô.
  pending_jobs_rp: { norm: (v) => v || null },
  admin_pin: { norm: (v) => (typeof v === 'string' && v) || (v && typeof v.pin === 'string' && v.pin) || '' },
}

export function emptyData() {
  const d = {}
  Object.keys(COLLECTIONS).forEach((k) => (d[k] = COLLECTIONS[k].norm(null)))
  return d
}

/** Nạp file Backup JSON của bản cũ (bkCollect) thành dữ liệu v2. */
export function dataFromBackup(p) {
  if (!p || typeof p !== 'object') throw new Error('File không đúng định dạng backup')
  const d = emptyData()
  const cfg = { ...(p.cfg || {}) }
  if (!cfg.attItems && Array.isArray(p.att_items)) cfg.attItems = p.att_items
  d.cfg = COLLECTIONS.cfg.norm(cfg)
  ;['sessions', 'scores', 'actions', 'jobnotes', 'projects', 'kpis', 'issues', 'pending_jobs', 'sharepoint_jobs',
    'app_users', 'profiles', 'quan_sat', 'conversations', 'notifications'].forEach((k) => {
    if (p[k] != null) d[k] = COLLECTIONS[k].norm(p[k])
  })
  return d
}

/** Gom dữ liệu đang có thành file backup cùng định dạng bản cũ. */
export function backupFromData(d, reason = 'manual') {
  return {
    v: 1,
    at: new Date().toISOString(),
    reason,
    cfg: d.cfg,
    sessions: d.sessions,
    scores: d.scores,
    actions: d.actions,
    jobnotes: d.jobnotes,
    projects: d.projects,
    kpis: d.kpis,
    issues: d.issues,
    pending_jobs: d.pending_jobs,
    sharepoint_jobs: d.sharepoint_jobs,
    att_items: d.cfg.attItems,
    app_users: d.app_users,
    profiles: d.profiles,
    quan_sat: d.quan_sat,
  }
}
