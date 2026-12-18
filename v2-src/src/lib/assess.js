// Logic thuần cho tab Chấm điểm (Assess): tạo / lưu & khóa / xóa đợt chấm, nhập / xuất Excel.
// Không dùng React → chạy được trong node --test.
import { bestSession, sessHasScores } from '../data/normalize.js'

// Cấu trúc dữ liệu giữ đúng bản cũ:
//   sessions: [{ id, date, cycle, label, members, locked?, lockedMembers?: { tên: true } }]
//   scores:   { sessId: { tên: { "SBU||Lvl||Cat||skill": điểm, "attitude||<id>": điểm } } }

export const CYCLES = ['Plan', 'Do', 'Check', 'Action']
const SHEETS_SKIP = ['Action Items', 'Sessions']
// Giống JOB_COL_RE trong data/normalize.js: nhận ra sheet job bị nhập nhầm (không phải sheet điểm).
const JOB_COL_RE =
  /so number|eu account|assigned|job description|planned start|province|district|division|created by|numberofdevices|sap id|internal notes|scheduling notes|workorder description|technician|service territory|work type|sub work type|problem description|account name/i

const clone = (o) => JSON.parse(JSON.stringify(o || {}))
const str = (v) => String(v == null ? '' : v).trim()

/* ---------- Khóa ---------- */
export const sessLocked = (s) => !!(s && s.locked)
export const memLocked = (s, name) => !!(s && (s.locked || (s.lockedMembers && s.lockedMembers[name])))

/** Người trong đợt: danh sách riêng của đợt, không có thì cả đội. */
export const sessMembers = (s, allMembers) => (s && Array.isArray(s.members) && s.members.length ? s.members : allMembers)

/* ---------- Tạo / lưu / xóa đợt ---------- */

/**
 * Tạo đợt mới: chỉ cần ngày và người được chấm, không chọn chu kỳ PDCA nữa.
 * Không gắn file → điền sẵn điểm hiện tại = bản sao điểm của đợt chấm mới nhất (theo ngày, có điểm),
 * nên đợt mới luôn giữ đủ điểm cả đội và Tổng quan chỉ cần đọc đợt cuối cùng.
 * form: { date, label }, picked: người được chọn (rỗng = cả đội).
 * imported: kết quả importForSession (nếu có gắn file).
 * Đợt cũ có trường cycle vẫn giữ nguyên; đợt mới không ghi cycle.
 */
export function createSession({ sessions, scores, form, members, picked, imported, id }) {
  const label = form.label || `Đợt chấm ${form.date}`
  let sessMs = picked && picked.length ? picked.slice() : members.slice()
  let sc
  if (imported) {
    sc = imported.scores
    if (imported.members.length) sessMs = imported.members.slice()
  } else {
    const prev = bestSession(sessions, scores)
    sc = prev && scores[prev.id] ? clone(scores[prev.id]) : {}
  }
  const sess = { id, date: form.date, label, members: sessMs }
  return { sess, sessions: [...sessions, sess], scores: { ...scores, [id]: sc } }
}

/**
 * Điểm Check của PDCA, hoặc "Chấm nhanh 1 skill" ở Tổng quan → một đợt chấm mới, đã khóa: chép điểm của
 * đợt mới nhất, đổi đúng các skill của người đó (changes: { khóa skill: điểm }). Đợt cũ không bị sửa.
 * note (không bắt buộc): ghi chú lưu kèm đợt.
 */
export function pdcaScoreSession({ sessions, scores, member, changes, label, date, id, note }) {
  const r = createSession({ sessions, scores, form: { date, label }, members: [member], picked: [member], id })
  r.scores[id][member] = { ...(r.scores[id][member] || {}), ...changes }
  const sess = { ...r.sess, locked: true, lockedMembers: { [member]: true }, ...(note ? { note } : {}) }
  return { sess, sessions: [...sessions, sess], scores: r.scores }
}

/** Lưu điểm nháp của một người rồi khóa người đó. */
export function saveMember({ sessions, scores, sessId, member, draft }) {
  return {
    scores: { ...scores, [sessId]: { ...(scores[sessId] || {}), [member]: { ...(draft || {}) } } },
    sessions: sessions.map((s) => (s.id !== sessId ? s : { ...s, lockedMembers: { ...(s.lockedMembers || {}), [member]: true } })),
  }
}

/** Lưu điểm nháp của mọi người trong đợt rồi khóa cả đợt. draft: { tên: {khóa: điểm} } */
export function saveAll({ sessions, scores, sessId, members, draft }) {
  const bag = { ...(scores[sessId] || {}) }
  const lm = {}
  members.forEach((m) => {
    if (draft[m]) bag[m] = draft[m]
    lm[m] = true
  })
  return {
    scores: { ...scores, [sessId]: bag },
    sessions: sessions.map((s) => (s.id !== sessId ? s : { ...s, locked: true, lockedMembers: { ...(s.lockedMembers || {}), ...lm } })),
  }
}

export function deleteSession({ sessions, scores, id }) {
  const sc = { ...scores }
  delete sc[id]
  return { sessions: sessions.filter((s) => s.id !== id), scores: sc }
}

/** Đợt có điểm ngay trước đợt curId (sessions đã sắp theo ngày) — dùng để so điểm cũ. */
export function prevSession(sessions, scores, curId) {
  const i = sessions.findIndex((s) => s.id === curId)
  for (let j = i - 1; j >= 0; j--) if (sessHasScores(scores[sessions[j].id])) return sessions[j]
  return null
}

/** Điểm có đổi so với điểm cũ không (null / '' = chưa chấm). */
export function scoreChanged(oldV, newV) {
  const n = (v) => (v == null || v === '' ? null : Number(v))
  return n(oldV) !== n(newV)
}

/** Đặt một điểm trong nháp (null/'' = xóa điểm). */
export function setDraftScore(draft, member, key, value) {
  const mine = { ...(draft[member] || {}) }
  if (value == null || value === '') delete mine[key]
  else mine[key] = value
  return { ...draft, [member]: mine }
}

/* ---------- Đọc sheet điểm ---------- */

/** Vị trí các cột trong dòng tiêu đề (mt4SkillHdr cũ). Có hoặc không có cột 2nd Category. */
export function headerLayout(row) {
  const low = (row || []).map((e) => str(e).toLowerCase())
  const idx = (n) => low.indexOf(n)
  let iSbu = idx('sbu'), iLvl = idx('level'), iCat = idx('category'), iSkill = idx('skill')
  const iCat2 = low.findIndex((e) => ['2nd category', '2ndcategory', 'second category', 'category 2'].includes(e))
  if (iSbu < 0) iSbu = 0
  if (iLvl < 0) iLvl = 1
  if (iCat < 0) iCat = 2
  if (iSkill < 0) iSkill = iCat2 >= 0 ? iCat2 + 1 : 3
  const memStart = Math.max(iSbu, iLvl, iCat, iSkill, iCat2) + 1
  return { iSbu, iLvl, iCat, iCat2, iSkill, memStart, hasCat2: iCat2 >= 0 }
}

const toNum = (v) => {
  if (v == null || v === '') return null
  const n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.'))
  return isNaN(n) ? null : n
}

/** Dòng "Attitude" → khóa "attitude||<id>". File xuất ghi nhãn (Job Speed) nên dò cả nhãn lẫn id. */
export function attKey(item, attItems = []) {
  const s = str(item)
  const hit = attItems.find((a) => a.id === s || str(a.label).toLowerCase() === s.toLowerCase())
  return 'attitude||' + (hit ? hit.id : s)
}

/**
 * Đọc một sheet điểm. rows = mảng dòng (dòng 0 là tiêu đề).
 * Trả null nếu không phải sheet điểm (sheet job nhập nhầm, hoặc không có số nào).
 * → { members, skills: cây SBU/Lvl/Cat/[skill], cat2: {khóa: cat2}, scores: { tên: {khóa: điểm} } }
 */
export function parseScoreSheet(rows, attItems = []) {
  if (!rows || rows.length < 2) return null
  const h = headerLayout(rows[0])
  const members = rows[0].slice(h.memStart).map(str).filter(Boolean)
  const body = rows.slice(1)
  const hasNum = body.some((r) => r.slice(h.memStart).some((v) => toNum(v) != null))
  if (members.some((m) => JOB_COL_RE.test(m)) || !hasNum) return null

  const skills = {}
  const cat2 = {}
  const scores = {}
  members.forEach((m) => (scores[m] = {}))
  body.forEach((r) => {
    const sbu = str(r[h.iSbu]), lvl = str(r[h.iLvl]), cat = str(r[h.iCat]), item = str(r[h.iSkill])
    const c2 = h.hasCat2 ? str(r[h.iCat2]) : ''
    let key = null
    if (sbu === 'Attitude') key = item ? attKey(item, attItems) : null
    else if (sbu && lvl && cat && item) {
      key = `${sbu}||${lvl}||${cat}||${item}`
      const list = (((skills[sbu] ||= {})[lvl] ||= {})[cat] ||= [])
      if (!list.includes(item)) list.push(item)
      if (c2) cat2[key] = c2
    }
    if (!key) return
    members.forEach((m, col) => {
      const v = toNum(r[h.memStart + col])
      if (v != null) scores[m][key] = v
    })
  })
  return { members, skills, cat2, scores }
}

/** Gộp cây skill b vào a (không xóa gì của a). */
export function mergeSkills(a, b) {
  const out = clone(a)
  Object.entries(b || {}).forEach(([sbu, lvls]) =>
    Object.entries(lvls).forEach(([lvl, cats]) =>
      Object.entries(cats).forEach(([cat, items]) => {
        const list = (((out[sbu] ||= {})[lvl] ||= {})[cat] ||= [])
        items.forEach((it) => list.includes(it) || list.push(it))
      }),
    ),
  )
  return out
}

const addMembers = (list, more) => {
  const out = list.slice()
  more.forEach((m) => out.includes(m) || out.push(m))
  return out
}

/**
 * Gắn file Excel khi tạo đợt mới: mọi sheet điểm gộp vào MỘT đợt.
 * sheets: [{ name, rows }] → { members, skills, cat2, scores } hoặc null nếu không có sheet điểm nào.
 */
export function importForSession(sheets, attItems = []) {
  let out = null
  sheets
    .filter((s) => !SHEETS_SKIP.includes(s.name))
    .forEach((s) => {
      const p = parseScoreSheet(s.rows, attItems)
      if (!p) return
      if (!out) out = { members: [], skills: {}, cat2: {}, scores: {} }
      out.members = addMembers(out.members, p.members)
      out.skills = mergeSkills(out.skills, p.skills)
      Object.assign(out.cat2, p.cat2)
      p.members.forEach((m) => (out.scores[m] = { ...(out.scores[m] || {}), ...p.scores[m] }))
    })
  return out
}

/** Tên sheet của một đợt khi xuất (≤31 ký tự, bỏ ký tự Excel cấm). */
export const sheetNameOf = (s, max = 31) =>
  `${s.date || ''} ${s.cycle || ''} ${s.label || s.id}`.replace(/[/[\]*?:\\]/g, '_').slice(0, max)

/**
 * Nhập Excel toàn bộ (file xuất từ app): mỗi sheet điểm là một đợt.
 * Tìm đợt theo tên sheet / nhãn / id (trong sheet "Sessions" rồi trong dữ liệu hiện có); không thấy → đợt mới.
 * → { sessions, scores, skills (null nếu file không có skill), cat2, newMembers, count, lastId }
 * Như bản cũ: nếu file có skill thì cây skill được THAY bằng cây trong file.
 */
export function importAll({ sheets, sessions, scores, attItems = [], now = () => Date.now(), todayStr }) {
  const outSessions = sessions.slice()
  const outScores = { ...scores }
  const meta = []
  const sessSheet = sheets.find((s) => s.name === 'Sessions')
  if (sessSheet)
    sessSheet.rows.slice(1).forEach(([id, date, cycle, label]) => {
      if (id && date) meta.push({ id: str(id), date: str(date), cycle: str(cycle) || 'Do', label: str(label) || `${str(cycle)} – ${str(date)}` })
    })
  const findSess = (name) => {
    for (const pool of [meta, outSessions]) {
      const hit = pool.find((x) => sheetNameOf(x) === name) || pool.find((x) => (x.label || '').slice(0, 31) === name) || pool.find((x) => x.id === name)
      if (hit) return hit
    }
    return null
  }
  let skills = {}, cat2 = {}, newMembers = [], count = 0, lastId = null
  sheets
    .filter((s) => !SHEETS_SKIP.includes(s.name))
    .forEach((sh, idx) => {
      const p = parseScoreSheet(sh.rows, attItems)
      if (!p) return
      newMembers = addMembers(newMembers, p.members)
      skills = mergeSkills(skills, p.skills)
      Object.assign(cat2, p.cat2)
      const sess = findSess(sh.name) || meta[idx] || {
        id: `sess_${now()}_${count}`,
        date: todayStr || new Date().toISOString().slice(0, 10),
        cycle: 'Do',
        label: sh.name,
        members: p.members,
      }
      if (!outSessions.find((x) => x.id === sess.id)) outSessions.push({ ...sess, members: sess.members || p.members })
      const bag = { ...(outScores[sess.id] || {}) }
      p.members.forEach((m) => (bag[m] = { ...(bag[m] || {}), ...p.scores[m] }))
      outScores[sess.id] = bag
      lastId = sess.id
      count++
    })
  const hasSkills = Object.keys(skills).length > 0
  return { sessions: outSessions, scores: outScores, skills: hasSkills ? skills : null, cat2: hasSkills ? cat2 : null, newMembers, count, lastId }
}

/* ---------- Xuất Excel ---------- */

/**
 * Dựng các sheet để xuất (T5 cũ). flat: danh sách skill đã trải ({sbu,lvl,cat,cat2,item,key}).
 * → [{ name, rows, cols }] ; ô chưa chấm để trống (bản cũ ghi 0).
 */
export function buildExport({ members, flat, attItems, sessions, scores, actions = [] }) {
  const hasC2 = flat.some((s) => s.cat2)
  const head = hasC2 ? ['SBU', 'Level', 'Category', '2nd Category', 'Skill'] : ['SBU', 'Level', 'Category', 'Skill']
  const cell = (sc, m, k) => (sc[m] && sc[m][k] != null && sc[m][k] !== '' ? sc[m][k] : '')
  const used = []
  const out = sessions.map((s) => {
    const sc = scores[s.id] || {}
    const rows = [[...head, ...members]]
    flat.forEach((k) => rows.push([k.sbu, k.lvl, k.cat, ...(hasC2 ? [k.cat2 || ''] : []), k.item, ...members.map((m) => cell(sc, m, k.key))]))
    attItems.forEach((a) =>
      rows.push(['Attitude', '—', 'Behaviour', ...(hasC2 ? [''] : []), a.label || a.id, ...members.map((m) => cell(sc, m, 'attitude||' + a.id))]),
    )
    let name = sheetNameOf(s)
    for (let n = 2; used.includes(name); n++) name = sheetNameOf(s, 31 - `_${n}`.length) + `_${n}`
    used.push(name)
    const cols = [16, 10, 24, ...(hasC2 ? [22] : []), 40, ...members.map(() => 14)]
    return { name, rows, cols }
  })
  out.push({
    name: 'Action Items',
    rows: [['ID', 'Member', 'Date', 'Action', 'Done'], ...actions.map((a) => [a.id, a.member || 'All Team', a.date, a.text, a.done ? '✓' : ''])],
    cols: [14, 16, 12, 50, 6],
  })
  out.push({ name: 'Sessions', rows: [['ID', 'Date', 'Cycle', 'Label'], ...sessions.map((s) => [s.id, s.date, s.cycle, s.label])], cols: [24, 12, 10, 30] })
  return out
}

/** Chọn đợt để xuất như bản cũ: 'latest' = đợt cuối danh sách, 'all' = tất cả (mới trước), hoặc một id. */
export function pickExportSessions(sessions, choice) {
  const ex = choice === 'all' ? [...sessions].reverse() : choice === 'latest' ? sessions.slice(-1) : sessions.filter((s) => s.id === choice)
  return ex.length ? ex : sessions
}
