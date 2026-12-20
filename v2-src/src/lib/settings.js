// Logic thuần cho tab Cài đặt (không JSX): profile & tài khoản, PIN admin, thành viên/kỹ năng,
// mục thái độ, cấu hình cột Job Note, sao lưu/khôi phục, nhập/xuất Excel chấm điểm.
// Mọi hàm trả về giá trị MỚI (không sửa dữ liệu đầu vào). Định dạng giữ đúng bản cũ.
import { normUsers, normProfiles, normPerms, flattenSkills, skillKey, sessLooksJob } from '../data/normalize.js'
import { newId } from '../data/ids.js'
import { hashPw, pwOk } from './auth.js'
import { dataFromBackup } from '../data/collections.js'

/* ================= Profile (profiles) ================= */

/** Gói danh sách profile chuẩn, rev = thời điểm sửa. */
export const packProfiles = (list) => ({ ...normProfiles({ list }), rev: Date.now() })

/** Tạo profile mới. → { error } hoặc { profiles } */
export function addProfile(profiles, { name, isAdmin, perms } = {}) {
  const n = String(name || '').trim()
  if (!n) return { error: 'Nhập tên profile' }
  if (profiles.list.some((p) => p.name.toLowerCase() === n.toLowerCase())) return { error: 'Tên profile đã có' }
  const row = { id: newId('pf'), name: n, isAdmin: !!isAdmin, perms: normPerms(perms) }
  return { profiles: packProfiles([...profiles.list, row]) }
}

/** Đổi tên / cờ admin của profile. */
export function updateProfile(profiles, id, patch) {
  if (!profiles.list.some((p) => p.id === id)) return { error: 'Profile không còn' }
  const name = patch && patch.name != null ? String(patch.name).trim() : null
  if (name !== null && !name) return { error: 'Nhập tên profile' }
  if (name && profiles.list.some((p) => p.id !== id && p.name.toLowerCase() === name.toLowerCase()))
    return { error: 'Tên profile đã có' }
  return {
    profiles: packProfiles(
      profiles.list.map((p) => {
        if (p.id !== id) return p
        return {
          ...p,
          name: name != null ? name : p.name,
          isAdmin: patch && 'isAdmin' in patch ? !!patch.isAdmin : p.isAdmin,
        }
      }),
    ),
  }
}

/** Bật/tắt quyền trên profile. field 'show': tắt Hiện → tắt Sửa; field 'edit': bật Sửa → bắt buộc Hiện. */
export function toggleProfilePerm(profiles, id, key, field) {
  if (!profiles.list.some((p) => p.id === id)) return { error: 'Profile không còn' }
  return {
    profiles: packProfiles(
      profiles.list.map((p) => {
        if (p.id !== id) return p
        const cur = p.perms[key] || { show: true, edit: false }
        const next =
          field === 'show' ? { show: !cur.show, edit: !cur.show ? cur.edit : false } : { show: true, edit: !cur.edit }
        return { ...p, perms: { ...p.perms, [key]: next } }
      }),
    ),
  }
}

/** Xóa profile — chỉ khi không còn user nào gán. */
export function deleteProfile(profiles, users, id) {
  if (!profiles.list.some((p) => p.id === id)) return { error: 'Profile không còn' }
  const n = (users.list || []).filter((u) => u.profileId === id).length
  if (n) return { error: 'Còn {n} tài khoản đang dùng profile này'.replace('{n}', String(n)) }
  return { profiles: packProfiles(profiles.list.filter((p) => p.id !== id)) }
}

/* ================= Tài khoản (app_users) ================= */

/** Gói danh sách user thành app_users chuẩn, rev = thời điểm sửa (giống persistAppUsers cũ). */
export const packUsers = (list) => ({ ...normUsers({ list }), rev: Date.now() })

const checkNewPw = (npw, npw2) =>
  !npw || npw.length < 4 ? 'Mật khẩu mới tối thiểu 4 ký tự' : npw !== npw2 ? 'Xác nhận mật khẩu không khớp' : ''

/** Người dùng tự đổi mật khẩu (cần mật khẩu hiện tại). → { error } hoặc { users } */
export function changeOwnPassword(users, login, cur, npw, npw2) {
  const err = checkNewPw(npw, npw2)
  if (err) return { error: err }
  const u = users.list.find((x) => x.login === login)
  if (!u) return { error: 'Tài khoản không còn' }
  if (!pwOk(u, cur)) return { error: 'Mật khẩu hiện tại không đúng' }
  return { users: packUsers(users.list.map((x) => (x.login === login ? { ...x, pw: hashPw(login, npw) } : x))) }
}

/** Admin đặt lại mật khẩu cho user có id. */
export function adminResetPassword(users, id, npw, npw2) {
  const err = checkNewPw(npw, npw2)
  if (err) return { error: err }
  if (!users.list.some((x) => x.id === id)) return { error: 'Chọn user cần reset' }
  return { users: packUsers(users.list.map((x) => (x.id === id ? { ...x, pw: hashPw(x.login, npw) } : x))) }
}

/** Tạo tài khoản mới (bắt buộc có profile). → { error } hoặc { users } */
export function addUser(users, profiles, { login, name, pw, profileId } = {}) {
  const lg = String(login || '').trim().toLowerCase()
  if (!lg) return { error: 'Nhập tên đăng nhập' }
  if (users.list.some((x) => x.login === lg)) return { error: 'Tên đăng nhập đã có' }
  const err = checkNewPw(pw, pw)
  if (err) return { error: err }
  if (!profileId || !profiles.list.some((p) => p.id === profileId)) return { error: 'Chọn profile' }
  const pf = profiles.list.find((p) => p.id === profileId)
  const row = {
    id: newId('u'),
    login: lg,
    name: String(name || lg).trim(),
    pw: hashPw(lg, pw),
    profileId,
    role: pf && pf.isAdmin ? 'admin' : 'user',
    perms: {},
  }
  return { users: packUsers([...users.list, row]) }
}

/** Gán lại profile cho user. Đồng bộ role legacy theo isAdmin của profile. */
export function setUserProfile(users, profiles, id, profileId) {
  if (!users.list.some((x) => x.id === id)) return { error: 'Tài khoản không còn' }
  if (!profileId || !profiles.list.some((p) => p.id === profileId)) return { error: 'Chọn profile' }
  const pf = profiles.list.find((p) => p.id === profileId)
  return {
    users: packUsers(
      users.list.map((x) =>
        x.id === id ? { ...x, profileId, role: pf && pf.isAdmin ? 'admin' : 'user' } : x,
      ),
    ),
  }
}

/** Xóa tài khoản theo id. */
export function deleteUser(users, id) {
  if (!users.list.some((x) => x.id === id)) return { error: 'Tài khoản không còn' }
  return { users: packUsers(users.list.filter((x) => x.id !== id)) }
}

/* ================= PIN admin ================= */

/** Đổi PIN: so với PIN đang lưu (stored). → { error } hoặc { pin } */
export function changePin(stored, cur, npin, npin2) {
  if (cur !== stored) return { error: 'PIN hiện tại không đúng' }
  if (!npin || npin.length < 4) return { error: 'PIN phải ít nhất 4 ký tự' }
  if (npin !== npin2) return { error: 'Xác nhận không khớp' }
  return { pin: npin }
}

/* ================= Thành viên ================= */

export function addMember(members, name) {
  const n = String(name || '').trim()
  return !n || members.includes(n) ? members : [...members, n]
}
export const removeMember = (members, name) => members.filter((m) => m !== name)

/* ================= Cây kỹ năng: skills {SBU:{Level:{Category:[skill]}}} + skillCat2 ================= */

const clone = (o) => JSON.parse(JSON.stringify(o || {}))
// Xóa / đổi tiền tố khóa skillCat2 khi xóa hoặc đổi tên nhóm (khóa dạng "SBU||Lvl||Cat||skill")
function dropC2(c2, prefix) {
  const o = {}
  Object.keys(c2).forEach((k) => !k.startsWith(prefix) && (o[k] = c2[k]))
  return o
}
function moveC2(c2, from, to) {
  const o = {}
  Object.keys(c2).forEach((k) => (o[k.startsWith(from) ? to + k.slice(from.length) : k] = c2[k]))
  return o
}

/** SBU mới có sẵn 3 level rỗng (giống bản cũ). */
export function addSbu(skills, c2, name) {
  const n = String(name || '').trim()
  if (!n || skills[n]) return { skills, skillCat2: c2 }
  return { skills: { ...skills, [n]: { Basic: {}, Advance: {}, Expert: {} } }, skillCat2: c2 }
}
export function deleteSbu(skills, c2, sbu) {
  const s = { ...skills }
  delete s[sbu]
  return { skills: s, skillCat2: dropC2(c2, sbu + '||') }
}
export function addCategory(skills, c2, sbu, lvl, name) {
  const n = String(name || '').trim()
  if (!n) return { skills, skillCat2: c2 }
  const s = clone(skills)
  s[sbu][lvl] = s[sbu][lvl] || {}
  s[sbu][lvl][n] = s[sbu][lvl][n] || []
  return { skills: s, skillCat2: c2 }
}
export function renameCategory(skills, c2, sbu, lvl, cat, name) {
  const n = String(name || '').trim()
  if (!n || n === cat) return { skills, skillCat2: c2 }
  const s = clone(skills)
  const items = s[sbu][lvl][cat]
  delete s[sbu][lvl][cat]
  s[sbu][lvl][n] = items
  return { skills: s, skillCat2: moveC2(c2, skillKey(sbu, lvl, cat, ''), skillKey(sbu, lvl, n, '')) }
}
export function deleteCategory(skills, c2, sbu, lvl, cat) {
  const s = clone(skills)
  delete s[sbu][lvl][cat]
  return { skills: s, skillCat2: dropC2(c2, skillKey(sbu, lvl, cat, '')) }
}
export function addSkill(skills, c2, sbu, lvl, cat, name) {
  const n = String(name || '').trim()
  if (!n || skills[sbu][lvl][cat].includes(n)) return { skills, skillCat2: c2 }
  const s = clone(skills)
  s[sbu][lvl][cat].push(n)
  return { skills: s, skillCat2: c2 }
}
export function renameSkill(skills, c2, sbu, lvl, cat, item, name) {
  const n = String(name || '').trim()
  if (!n || n === item) return { skills, skillCat2: c2 }
  const s = clone(skills)
  s[sbu][lvl][cat] = s[sbu][lvl][cat].map((x) => (x === item ? n : x))
  const o = { ...c2 }
  const oldK = skillKey(sbu, lvl, cat, item)
  if (o[oldK] != null) {
    o[skillKey(sbu, lvl, cat, n)] = o[oldK]
    delete o[oldK]
  }
  return { skills: s, skillCat2: o }
}
export function deleteSkill(skills, c2, sbu, lvl, cat, item) {
  const s = clone(skills)
  s[sbu][lvl][cat] = s[sbu][lvl][cat].filter((x) => x !== item)
  const o = { ...c2 }
  delete o[skillKey(sbu, lvl, cat, item)]
  return { skills: s, skillCat2: o }
}
/** So tên skill: bỏ hoa/thường, dấu tiếng Việt, khoảng trắng thừa ("Đấu  điện" = "dau dien"). */
export const normSkillName = (s) =>
  String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim()
/**
 * Skill đã có trong cùng SBU (mọi Level, mọi nhóm) trùng tên với `name` → { sbu, lvl, cat, item } hoặc null.
 * Chỉ so trong một SBU vì dữ liệu thật có cùng tên skill ở nhiều SBU (vd "Đào tạo vận hành cho khách hàng").
 */
export function findSameSkill(skills, sbu, name) {
  const n = normSkillName(name)
  if (!n) return null
  for (const [lvl, cats] of Object.entries(skills?.[sbu] || {}))
    for (const [cat, items] of Object.entries(cats || {}))
      for (const item of Array.isArray(items) ? items : []) if (normSkillName(item) === n) return { sbu, lvl, cat, item }
  return null
}
/**
 * Gợi ý skill có từ khóa giống `q` (ô "Tên skill mới" của Chấm nhanh). flat: danh sách từ flattenSkills.
 * Điểm = số từ (≥ 2 ký tự, đã bỏ dấu) của q có trong tên skill; hòa thì từ đúng cả dấu trước ("băng" hơn "bằng"),
 * rồi cùng nhóm → cùng Level → cùng SBU. Có skill chứa đủ mọi từ thì chỉ hiện những skill đó
 * (gõ "độ nhạy" không kéo theo các skill chỉ có "động").
 */
export function searchSkills(flat, q, at = {}, limit = 6) {
  const raw = String(q || '').toLowerCase().split(/\s+/).filter((w) => w.length >= 2)
  const words = [...new Set(raw.map(normSkillName))]
  if (!words.length) return []
  const near = (s) => (s.sbu === at.sbu) + (s.sbu === at.sbu && s.lvl === at.lvl) + (s.sbu === at.sbu && s.lvl === at.lvl && s.cat === at.cat)
  const hits = flat
    .map((s) => ({
      s,
      hit: words.filter((w) => normSkillName(s.item).includes(w)).length,
      exact: raw.filter((w) => s.item.toLowerCase().includes(w)).length,
    }))
    .filter((x) => x.hit > 0)
  const all = hits.filter((x) => x.hit === words.length)
  return (all.length ? all : hits)
    .sort((a, b) => b.hit - a.hit || b.exact - a.exact || near(b.s) - near(a.s))
    .slice(0, limit)
    .map((x) => x.s)
}
/** Lọc danh sách skill theo ô tìm (cách khớp như searchSkills), giữ nguyên thứ tự cây. Ô trống / từ quá ngắn → giữ cả danh sách. */
export function filterBySearch(list, q) {
  if (!String(q || '').split(/\s+/).some((w) => w.length >= 2)) return list
  const keys = new Set(searchSkills(list, q, {}, Infinity).map((s) => s.key))
  return list.filter((s) => keys.has(s.key))
}
/** Thêm skill mới vào nhóm (tạo nhóm nếu chưa có) — dùng ở Chấm nhanh. Trùng skill cùng SBU thì không thêm. */
export function addNewSkill(skills, c2, sbu, lvl, cat, name) {
  if (findSameSkill(skills, sbu, name)) return { skills, skillCat2: c2 }
  const r = addCategory(skills, c2, sbu, lvl, cat)
  return addSkill(r.skills, r.skillCat2, sbu, lvl, String(cat).trim(), name)
}
export const countSkills = (node) =>
  Array.isArray(node) ? node.length : Object.values(node || {}).reduce((s, v) => s + countSkills(v), 0)

/* ================= Mục thái độ (cfg.attItems) ================= */

/** Bộ mục cố định theo id (bản cũ), chỉ đổi được nhóm / tên / mô tả. Chuẩn hóa (normAttItems) khi lưu. */
export const setAttField = (list, id, field, value) => list.map((a) => (a.id === id ? { ...a, [field]: value } : a))

/** Mục thái độ trùng tên (bỏ hoa/thường, dấu) trong cùng nhóm, hoặc null. */
export const findSameAtt = (list, group, label) => list.find((a) => a.group === group && normSkillName(a.label) === normSkillName(label)) || null

/** Thêm mục thái độ mới (vd tiêu chí Kỷ luật); trùng tên trong nhóm thì giữ nguyên. */
export function addAttItem(list, group, label, id) {
  const n = String(label || '').trim()
  if (!n || findSameAtt(list, group, n)) return list
  return [...list, { id, group, label: n, desc: '' }]
}

/* ================= Sao lưu / khôi phục (file JSON định dạng bkCollect cũ) ================= */

const jobsOf = (x) => {
  const j = x && (x.jobs || x)
  return Array.isArray(j) ? j : []
}
export function scoreCount(scores) {
  let n = 0
  Object.values(scores || {}).forEach((s) =>
    Object.values(s || {}).forEach((m) => m && typeof m === 'object' && (n += Object.keys(m).length)),
  )
  return n
}
/** File có dữ liệu đáng giữ không (bkWorth cũ). */
export function backupWorth(p) {
  if (!p) return false
  return scoreCount(p.scores) > 0 || jobsOf(p.pending_jobs).length > 0 || jobsOf(p.sharepoint_jobs).length > 0 ||
    ((p.cfg && p.cfg.members) || []).length > 0
}
export function backupSummary(p) {
  return {
    at: p.at || '?',
    reason: p.reason || 'file',
    scores: scoreCount(p.scores),
    wo: jobsOf(p.pending_jobs).length,
    users: ((p.app_users && (p.app_users.list || p.app_users)) || []).length || 0,
  }
}
export const backupFileName = (p) => 'mtvn-ft-pi-backup-' + String(p.at || new Date().toISOString()).slice(0, 19).replace(/[:T]/g, '-') + '.json'

const RESTORE_KEYS = ['sessions', 'scores', 'actions', 'jobnotes', 'projects', 'kpis', 'issues', 'pending_jobs',
  'sharepoint_jobs', 'app_users', 'profiles', 'quan_sat']

/**
 * Kế hoạch khôi phục: danh sách [mục, giá trị đã chuẩn hóa] để save() từng mục.
 * app_users bị bỏ qua nếu danh sách hiện tại có NHIỀU user hơn file (bản cũ cũng từ chối "thu nhỏ" danh sách user).
 */
export function restorePlan(p, currentUsers) {
  const d = dataFromBackup(p)
  const entries = []
  if (p.cfg || p.att_items) entries.push(['cfg', d.cfg])
  let usersSkipped = false
  RESTORE_KEYS.forEach((k) => {
    if (p[k] == null) return
    if (k === 'app_users' && currentUsers.list.length > d.app_users.list.length) {
      usersSkipped = true
      return
    }
    entries.push([k, d[k]])
  })
  return { entries, usersSkipped }
}

/* ================= Excel: nhập cấu trúc kỹ năng (Excel điểm nằm ở src/lib/assess.js) ================= */

/** Tìm vị trí cột SBU / Level / Category / 2nd Category / Skill và cột thành viên đầu tiên (mt4SkillHdr). */
export function skillHeader(row) {
  const low = (row || []).map((e) => String(e == null ? '' : e).trim().toLowerCase())
  let iSbu = low.indexOf('sbu')
  let iLvl = low.indexOf('level')
  let iCat = low.indexOf('category')
  const iCat2 = low.findIndex((e) => ['2nd category', '2ndcategory', 'second category', 'category 2'].includes(e))
  let iSkill = low.indexOf('skill')
  if (iSbu < 0) iSbu = 0
  if (iLvl < 0) iLvl = 1
  if (iCat < 0) iCat = 2
  if (iSkill < 0) iSkill = iCat2 >= 0 ? iCat2 + 1 : 3
  const memStart = Math.max(iSbu, iLvl, iCat, iSkill, iCat2) + 1
  return { iSbu, iLvl, iCat, iCat2, iSkill, memStart, hasCat2: iCat2 >= 0 }
}

const str = (v) => (v == null ? '' : String(v).trim())
const num = (v) => (typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.')))

/** Đọc các dòng thành cây skill + skillCat2 (bỏ dòng Attitude). */
function buildSkills(rows, h) {
  const skills = {}
  const c2 = {}
  rows.slice(1).forEach((r) => {
    const [sbu, lvl, cat, item] = [r[h.iSbu], r[h.iLvl], r[h.iCat], r[h.iSkill]].map(str)
    if (!sbu || !lvl || !cat || !item || sbu === 'Attitude') return
    const list = (((skills[sbu] = skills[sbu] || {})[lvl] = skills[sbu][lvl] || {})[cat] = skills[sbu][lvl][cat] || [])
    if (!list.includes(item)) list.push(item)
    const v = h.hasCat2 ? str(r[h.iCat2]) : ''
    if (v) c2[skillKey(sbu, lvl, cat, item)] = v
  })
  return { skills, c2 }
}
// Cột thành viên: [{ name, col }] (giữ đúng vị trí cột kể cả khi có cột tiêu đề trống)
const memberCols = (row, h) =>
  (row || []).slice(h.memStart).map((v, i) => ({ name: str(v), col: h.memStart + i })).filter((m) => m.name)

/**
 * "Import Cấu trúc Skills": sheet đầu tiên (không phải Sessions / Action Items).
 * Thay toàn bộ skills + skillCat2; thay danh sách thành viên nếu có cột tên.
 * sheets: [{ name, rows }] → { error } hoặc { skills, skillCat2, members, message }
 */
export function importSkillStructure(sheets) {
  const sh = sheets.find((s) => s.name !== 'Sessions' && s.name !== 'Action Items')
  if (!sh) return { error: 'Không tìm thấy sheet dữ liệu trong file Excel.' }
  if (sh.rows.length < 2) return { error: 'File Excel trống.' }
  const h = skillHeader(sh.rows[0])
  const { skills, c2 } = buildSkills(sh.rows, h)
  const members = memberCols(sh.rows[0], h).map((m) => m.name)
  const nC2 = Object.keys(c2).length
  return {
    skills,
    skillCat2: c2,
    members,
    message:
      `Đã import cấu trúc: ${Object.keys(skills).length} SBU, ${countSkills(skills)} skill` +
      (nC2 ? `, ${nC2} có 2nd Category` : '') +
      (members.length ? ` · ${members.length} thành viên: ${members.join(', ')}` : ''),
  }
}
