// Logic thuần của tab Pending Job (không JSX, test được bằng node).
// Port từ các hàm pj* của bản cũ; giữ đúng cấu trúc dữ liệu `pending_jobs` = { jobs: [...], lastImport }.
import { newId, nowIso } from '../data/ids.js'

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const pad = (n) => String(n).padStart(2, '0')

/** Date → yyyy-mm-dd theo giờ máy */
export const isoOf = (d) => (d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : '')
export const todayIso = () => isoOf(new Date())

/** yyyy-mm-dd → dd-Mon-yyyy (vd 05-Dec-2026) */
export function fmtDate(iso) {
  if (!iso) return ''
  const p = String(iso).slice(0, 10).split('-')
  if (p.length !== 3) return String(iso)
  const [y, m, d] = p.map(Number)
  if (!y || !m || !d) return String(iso)
  return `${pad(d)}-${MONTHS[m - 1]}-${y}`
}

/** Đọc ngày từ Excel / chữ (số serial Excel, dd-Mon-yyyy, yyyy-mm-dd, dd/mm/yyyy) → yyyy-mm-dd */
export function parseDate(v) {
  if (v == null || v === '') return ''
  if (v instanceof Date && !isNaN(v)) return isoOf(v)
  if (typeof v === 'number' && isFinite(v)) {
    const e = new Date(Date.UTC(1899, 11, 30))
    e.setUTCDate(e.getUTCDate() + Math.floor(v))
    return e.toISOString().slice(0, 10)
  }
  const s = String(v).trim().replace(/,.*/, '').replace(/\s+\d{1,2}:\d{2}(\s*[AP]M)?$/i, '').trim()
  let m = s.match(/^(\d{1,2})[-/ .]([A-Za-z]{3})[-/ .](\d{4})$/)
  if (m) {
    const mon = MONTHS.findIndex((x) => x.toLowerCase() === m[2].toLowerCase())
    if (mon >= 0) return `${m[3]}-${pad(mon + 1)}-${pad(+m[1])}`
  }
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`
  m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  if (m) {
    const a = +m[1], b = +m[2]
    // ngày > 12 thì chắc chắn là dd/mm; còn lại hiểu là mm/dd (giống bản cũ)
    return a > 12 ? `${m[3]}-${pad(b)}-${pad(a)}` : `${m[3]}-${pad(a)}-${pad(b)}`
  }
  return s
}

export function splitSerials(v) {
  if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean)
  return String(v || '').split(/[,;\n\r\t]+/).map((x) => x.trim()).filter(Boolean)
}

/** Khóa so khớp số WO (bỏ khoảng trắng, dấu phẩy thừa) */
export const woKey = (w) => String(w || '').replace(/\s+/g, '').replace(/,+/g, ',').replace(/^,|,$/g, '')

const squash = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim()
/** "Dấu vân tay" một action để bỏ trùng khi gộp: ngày|người|nội dung */
export const actFingerprint = (a) => [parseDate(a.date) || '', squash(a.person), squash(a.content || a.raw)].join('|')

/** Một dòng ghi chú "05-Dec-2026 Nick Lai: nội dung" → action */
export function parseAction(s) {
  s = String(s == null ? '' : s).replace(/\t/g, ' ').replace(/\u00a0/g, ' ').trim()
  if (!s) return null
  const make = (m) => ({ id: newId('pj'), date: parseDate(`${m[1]}-${m[2].slice(0, 3)}-${m[3]}`), person: m[4].trim(), content: (m[5] || '').trim(), raw: s })
  let m = s.match(/^(\d{1,2})[.\-/ ]+([A-Za-z]{3,9})[.\-/ ]+(\d{4})\s+([^:]{1,80}?)\s*:\s*([\s\S]*)$/)
  if (m) return make(m)
  m = s.match(/^(\d{1,2})(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[.\-/ ]*(\d{4})\s+([^:]{1,80}?)\s*:\s*([\s\S]*)$/i)
  if (m) return make(m)
  return { id: newId('pj'), date: '', person: '', content: s, raw: s }
}

/** Ô ghi chú (Internal Note / Actions) chứa nhiều mục "dd-Mon-yyyy Tên: ..." → danh sách action */
export function parseNotesBlob(s) {
  s = String(s == null ? '' : s).replace(/\u00a0/g, ' ').replace(/\t/g, ' ').trim()
  if (!s) return []
  const re = /(\d{1,2})[.\-/ ]*(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[.\-/ ]*(\d{4})\s+([A-Za-z][A-Za-z0-9._\- ]{0,40}?)\s*:\s*/gi
  const hits = []
  let m
  while ((m = re.exec(s))) hits.push({ i: m.index, len: m[0].length, d: `${m[1]}-${m[2].slice(0, 3)}-${m[3]}`, p: m[4].trim() })
  if (!hits.length) {
    const a = parseAction(s)
    return a ? [a] : []
  }
  const trimDash = (x) => x.replace(/^[\s\-–—]+|[\s\-–—]+$/g, '').trim()
  const out = hits.map((h, i) => {
    const end = i + 1 < hits.length ? hits[i + 1].i : s.length
    return { id: newId('pj'), date: parseDate(h.d), person: h.p, content: trimDash(s.slice(h.i + h.len, end)), raw: s.slice(h.i, end).trim() }
  })
  const head = trimDash(s.slice(0, hits[0].i))
  if (head) out.unshift({ id: newId('pj'), date: '', person: '', content: head, raw: head })
  return out.filter((a) => a.content)
}

/** Tên kỹ thuật viên trong file → tên trong danh sách thành viên (khớp đúng, rồi khớp một phần) */
export function matchMember(name, members) {
  const s = String(name || '').trim()
  if (!s) return ''
  const low = s.toLowerCase()
  const list = members || []
  return (
    list.find((m) => String(m).toLowerCase() === low) ||
    list.find((m) => String(m).toLowerCase().includes(low) || low.includes(String(m).toLowerCase())) ||
    s
  )
}

export const newActionId = () => newId('pj')

const normAct = (a) => ({
  id: a.id || newId('pj'),
  date: parseDate(a.date),
  person: a.person || '',
  content: a.content || '',
  leadTime: parseDate(a.leadTime || a.lead_time),
  done: !!(a.done || a.task_done),
  doneDate: parseDate(a.doneDate || a.done_date),
})

/** Chuẩn hóa một job (giống pjNormJob) */
export function normJob(j) {
  j = j || {}
  return {
    id: j.id || newId('pj'),
    stt: j.stt || '',
    woStatus: j.woStatus || '',
    woType: j.woType || '',
    woNumber: String(j.woNumber || '').trim(),
    shipTo: j.shipTo || '',
    model: j.model || '',
    serials: splitSerials(j.serials != null ? j.serials : j.serial),
    jobDescription: j.jobDescription || '',
    territory: j.territory || '',
    city: j.city || '',
    ftHost: j.ftHost || '',
    ftSupport: j.ftSupport || '',
    startDate: parseDate(j.startDate),
    actions: Array.isArray(j.actions) ? j.actions.map(normAct) : [],
    // action đã xóa (admin) — giữ lại để xem lịch sử
    history: Array.isArray(j.history)
      ? j.history.map((a) => ({ ...normAct(a), deletedAt: a.deletedAt || '', deletedBy: a.deletedBy || '' }))
      : [],
    edits: Array.isArray(j.edits) ? j.edits : [],
  }
}

/** Chuẩn hóa cả mục pending_jobs (giống pjNorm) */
export function normPending(raw) {
  const d = raw && typeof raw === 'object' ? raw : {}
  const jobs = Array.isArray(d) ? d : Array.isArray(d.jobs) ? d.jobs : []
  const out = { jobs: jobs.map(normJob) }
  const li = !Array.isArray(d) && d.lastImport
  if (li && typeof li === 'object') {
    out.lastImport = {
      at: li.at || '', file: li.file || '', by: li.by || '',
      wo: +li.wo || 0, added: +li.added || 0, updated: +li.updated || 0, completed: +li.completed || 0, skipped: +li.skipped || 0,
    }
  }
  return out
}

const statusOf = (j) => squash(j && j.woStatus)
/** Job đã xong / đã hủy (theo WO Status) */
export function isDone(j) {
  const s = statusOf(j)
  if (!s || /in-?complet/.test(s)) return false
  return /\b(completed|complete|done|closed|finished|canceled|cancelled)\b/.test(s) || /complet/.test(s)
}
export const isIncomplete = (j) => /in-?complet/.test(statusOf(j))

/** Tình trạng hạn (lead-time) của một action. today: yyyy-mm-dd (mặc định hôm nay). */
export function actLead(a, today = todayIso()) {
  const lt = a && a.leadTime
  const done = !!(a && a.done)
  if (!lt) return { has: false, overdue: false, done, label: '', delta: null }
  const end = done ? a.doneDate || a.date || today : today
  const d1 = Date.parse(String(lt).slice(0, 10) + 'T00:00:00')
  const d2 = Date.parse(String(end).slice(0, 10) + 'T00:00:00')
  const delta = isNaN(d1) || isNaN(d2) ? null : Math.round((d2 - d1) / 864e5)
  let label = ''
  if (delta != null) {
    if (done) label = delta < 0 ? `Sớm ${-delta} ngày` : delta === 0 ? 'Đúng hạn' : `Muộn ${delta} ngày`
    else label = delta < 0 ? `Còn ${-delta} ngày` : delta === 0 ? 'Due hôm nay' : `Overdue ${delta} ngày`
  }
  return { has: true, overdue: !done && delta != null && delta > 0, done, label, delta }
}

export const jobOverdue = (j, today) => !!(j && (j.actions || []).some((a) => actLead(a, today).overdue))

/**
 * Quét action quá hạn → thêm thông báo (from 'system') cho mọi tài khoản xem được Pending Job.
 * Mỗi action quá hạn chỉ báo 1 lần / người / ngày (odKey). Trả về danh sách items mới, hoặc null nếu không có gì thêm.
 * canAccess(user) = user được xem mục 'pending'.
 */
export function scanOverdue(jobs, notifItems, users, canAccess, today = todayIso()) {
  const targets = (users || []).filter((u) => u && u.login && canAccess(u))
  if (!targets.length) return null
  const items = (notifItems || []).slice()
  let added = 0
  ;(jobs || []).forEach((job) =>
    (job.actions || []).forEach((a) => {
      const lead = actLead(a, today)
      const lt = String(a.leadTime || '').slice(0, 10)
      if (!lead.overdue || !a.id || !lt) return
      const odKey = `od:${a.id}:${lt}:${today}`
      let content = String(a.content || '').trim() || 'Action'
      if (content.length > 50) content = content.slice(0, 47) + '...'
      const body = `WO ${String(job.woNumber || '').trim() || '—'} · ${content} · Overdue ${lead.delta || 0} ngày`
      targets.forEach((u) => {
        const to = String(u.login).toLowerCase()
        if (items.some((n) => n.odKey === odKey && String(n.to || '').toLowerCase() === to)) return
        items.unshift({
          id: newId('cv'), to, from: 'system', title: 'Pending Job · Overdue', body: body.slice(0, 180),
          tab: 'pendingjobs', threadId: '', jobId: job.id || '', odKey, at: nowIso(), read: false,
        })
        added++
      })
    }),
  )
  return added ? items.slice(0, 200) : null
}

// ---------- Bảng: lọc theo cột, tìm, sắp xếp ----------

export const COLUMNS = [
  { key: 'woNumber', label: 'WO', w: 96 },
  { key: 'woStatus', label: 'Status', w: 118 },
  { key: 'woType', label: 'Type', w: 88 },
  { key: 'shipTo', label: 'Ship to', w: 130 },
  { key: 'territory', label: 'Territory', w: 108 },
  { key: 'city', label: 'City', w: 72 },
  { key: 'model', label: 'Model', w: 110 },
  { key: 'ftHost', label: 'FT host', w: 100 },
  { key: 'startDate', label: 'Start', w: 88 },
]
export const emptyFilters = () => Object.fromEntries(COLUMNS.map((c) => [c.key, []]))
export const PI_TERRITORIES = ['VN-HCM-PI', 'VN-HCM-T&L', 'VN-HN-PI', 'VN-HN-T&L']

/** Chữ hiển thị của một ô (dùng cho lọc) */
export function cellText(job, f) {
  if (f === 'serials') return (job.serials || []).join(', ')
  if (f === 'startDate') return fmtDate(job.startDate) || String(job.startDate || '')
  return String(job[f] ?? '')
}

/** Job qua được mọi bộ lọc cột (bỏ qua cột `except`) */
export const passFilters = (job, filters, except) =>
  Object.keys(filters).every((k) => k === except || !filters[k]?.length || filters[k].includes(cellText(job, k)))

/** Giá trị khác nhau của một cột, tính trên các job qua các bộ lọc cột KHÁC (như Excel) */
export function columnValues(jobs, filters, field) {
  const set = new Set()
  jobs.forEach((j) => passFilters(j, filters, field) && cellText(j, field) && set.add(cellText(j, field)))
  ;(filters[field] || []).forEach((v) => v && set.add(v))
  return [...set].sort((a, b) => a.localeCompare(b))
}

/** Giá trị đã có trong dữ liệu (cho ô chọn khi sửa) */
export function fieldOptions(jobs, field, cur) {
  const set = new Set(jobs.map((j) => cellText(j, field)).filter(Boolean))
  if (cur) set.add(String(cur))
  return [...set].sort((a, b) => a.localeCompare(b))
}

/** Tên trạng thái "Job Incomplete" đúng như trong dữ liệu (để bật nút lọc nhanh) */
export function incompleteStatuses(jobs) {
  const hit = jobs.map((j) => j.woStatus).find((v) => v && v.toLowerCase() === 'job incomplete')
  return [hit || 'Job Incomplete']
}

export const sameSet = (a, b) => (a || []).length === (b || []).length && (b || []).every((x) => (a || []).map(String).includes(String(x)))

/** Lọc theo cột + ô tìm, rồi sắp: chưa xong trước, có territory trước, WO giảm dần */
export function visibleJobs(jobs, filters, q) {
  const ql = String(q || '').toLowerCase()
  return jobs
    .filter((j) => {
      if (!passFilters(j, filters)) return false
      if (!ql) return true
      const blob = [j.stt, j.woNumber, j.shipTo, j.city, j.model, (j.serials || []).join(','), j.jobDescription, j.ftHost, j.ftSupport, j.woStatus, j.woType, j.territory]
      return blob.join(' ').toLowerCase().includes(ql)
    })
    .sort(
      (a, b) =>
        isDone(a) - isDone(b) ||
        (a.territory ? 0 : 1) - (b.territory ? 0 : 1) ||
        String(b.woNumber || '').localeCompare(String(a.woNumber || '')),
    )
}

/** Tìm job cần mở sẵn từ thông báo: khớp id, hoặc số WO (bỏ chữ "WO " ở đầu, cho phép khớp một phần) */
export function findFocusJob(jobs, focus) {
  if (!focus) return null
  const bare = (x) => String(x || '').trim().replace(/^WO\s+/i, '').trim()
  const match = (raw, j) => {
    const id = String(raw || '').split('#')[0].trim()
    const sid = bare(id)
    if (!sid) return false
    if (j.id === id || j.id === sid) return true
    const wo = String(j.woNumber || '').trim()
    const wob = bare(wo)
    if (!wo) return false
    return wo === id || wob === sid || wo.includes(sid) || (sid.includes(wob) && wob.length >= 6)
  }
  return jobs.find((j) => match(focus.jobId, j)) || jobs.find((j) => match(focus.wo, j)) || null
}

// ---------- Nhập Excel (report CRM hoặc file Pending Job) ----------

const hdr = (h) => String(h || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
export const unescapeCell = (v) =>
  String(v == null ? '' : v)
    .replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'").replace(/&nbsp;/gi, ' ').replace(/\u00a0/g, ' ').trim()

/** Dòng tiêu đề → vị trí từng cột (nhận cả tên cột report CRM lẫn file Pending Job) */
export function mapHeader(header) {
  const map = { actionCols: [] }
  header.forEach((h, idx) => {
    const k = hdr(h)
    if (!k) return
    if (/^(stt|no|nr)$/.test(k)) map.stt = idx
    else if (k.includes('work order status') || k.includes('wo status') || k === 'status') map.woStatus = idx
    else if (k.includes('sub work type')) map.subWorkType = idx
    else if (k === 'work type' || k.includes('wo type')) map.woType = idx
    else if (k.includes('sap id') || k.includes('wo number') || ['wo no', 'wo', 'work order'].includes(k)) map.woNumber = idx
    else if (k.includes('account name') || k.includes('ship to') || k === 'shipto' || k === 'account') map.shipTo = idx
    else if (k.includes('service order description') || k === 'model') map.model = idx
    else if (k.includes('workorder description') || k.includes('work order description')) map.workOrderDescription = idx
    else if (k.includes('serial')) map.serial = idx
    else if (k.includes('problem description') || k.includes('job description') || k === 'description' || k === 'job desc') map.jobDescription = idx
    else if (k.includes('technician last name')) map.ftLast = idx
    else if (k.includes('technician first name')) map.ftFirst = idx
    else if (k.includes('ft host') || ['host', 'assigned', 'technician'].includes(k)) map.ftHost = idx
    else if (k.includes('ft support') || k === 'support') map.ftSupport = idx
    else if (k.includes('actual start') || k.includes('start date') || k === 'start' || k.includes('planned start')) map.startDate = idx
    else if (k.includes('service territory') || k.includes('territory name') || k === 'territory') map.territory = idx
    else if (k === 'city') map.city = idx
    else if (k.includes('internal note') || k.includes('scheduling note') || /^actions?(\s*\d+)?$/.test(k) || k.startsWith('action ')) map.actionCols.push(idx)
  })
  return map
}

/** Thêm các action chưa có (theo dấu vân tay) vào danh sách đích. Sửa trực tiếp `target`. */
function addNewActs(target, list) {
  const fps = new Set(target.map(actFingerprint))
  let n = 0
  list.forEach((a) => {
    const fp = actFingerprint(a)
    if (fps.has(fp)) return
    target.push(a)
    fps.add(fp)
    n++
  })
  return n
}
const byDateDesc = (a, b) => String(b.date || '').localeCompare(String(a.date || ''))

/**
 * Đọc các dòng của sheet đầu tiên → danh sách job (đã gộp các dòng trùng WO).
 * Report CRM: chỉ lấy territory VN-HCM* / VN-HN*.
 * Trả về { error } hoặc { jobs, isReport, skipped, hasHcmPi }.
 */
export function parseImport(rows, members) {
  if (!rows || rows.length < 2) return { error: 'File Excel trống' }
  const head = rows[0] || []
  const map = mapHeader(head)
  if (map.woNumber == null && map.shipTo == null)
    return { error: 'Không nhận ra header report/Pending Job. Header: ' + head.slice(0, 6).join(' | ') }
  const isReport =
    map.woNumber != null &&
    (map.territory != null || map.ftFirst != null || map.subWorkType != null || String(head[map.woNumber] || '').toLowerCase().includes('sap'))

  let skipped = 0
  const incoming = []
  rows.slice(1).forEach((r) => {
    if (!r || !r.length) return
    const g = (k) => (map[k] == null ? '' : unescapeCell(r[map[k]]))
    const terr = g('territory')
    if (isReport && map.territory != null && !/^VN-(HCM|HN)/i.test(terr)) {
      skipped++
      return
    }
    const wo = g('woNumber')
    const wod = g('workOrderDescription')
    const model = g('model') || wod
    const desc = g('jobDescription') || (wod && wod !== model ? wod : '')
    if (!wo && !desc && !g('shipTo')) return
    const acts = []
    map.actionCols.forEach((ci) => {
      if (r[ci] != null && r[ci] !== '') addNewActs(acts, parseNotesBlob(unescapeCell(r[ci])))
    })
    incoming.push(
      normJob({
        stt: g('stt'),
        woStatus: g('woStatus'),
        woType: g('subWorkType') || g('woType'),
        woNumber: wo,
        shipTo: g('shipTo'),
        model,
        serial: g('serial'),
        jobDescription: desc,
        territory: terr,
        city: g('city'),
        ftHost: matchMember([g('ftFirst'), g('ftLast')].filter(Boolean).join(' ') || g('ftHost'), members),
        ftSupport: matchMember(g('ftSupport'), members),
        startDate: g('startDate'),
        actions: acts,
      }),
    )
  })

  // Report có nhiều dòng cùng WO (mỗi kỹ thuật viên một dòng) → gộp: người đầu là host, còn lại là support
  const byWo = {}
  const jobs = []
  incoming.forEach((job) => {
    const k = woKey(job.woNumber)
    if (!k || !byWo[k]) {
      if (k) byWo[k] = job
      jobs.push(job)
      return
    }
    const keep = byWo[k]
    const techs = []
    ;[keep.ftHost, keep.ftSupport, job.ftHost, job.ftSupport].forEach((t) =>
      String(t || '').split(',').forEach((x) => {
        x = x.trim()
        if (x && !techs.includes(x)) techs.push(x)
      }),
    )
    keep.ftHost = techs[0] || ''
    keep.ftSupport = techs.slice(1).join(', ')
    ;['woStatus', 'model', 'jobDescription', 'territory', 'city', 'woType', 'startDate', 'shipTo'].forEach((f) => job[f] && (keep[f] = job[f]))
    addNewActs(keep.actions, job.actions)
  })
  const hasHcmPi = isReport && jobs.some((j) => /^VN-HCM-PI$/i.test(String(j.territory || '').trim()))
  return { jobs, isReport, skipped, hasHcmPi }
}

/**
 * Gộp job nhập vào dữ liệu hiện có (giống pjMerge + keepOldActs). Không bao giờ xóa WO đang có.
 * WO đã có: cập nhật các trường có giá trị (trừ Ship to — giữ bản trên web), thêm action mới, sắp action theo ngày giảm dần.
 * WO mới: thêm vào cuối.
 */
export function mergeImport(current, incoming) {
  const jobs = normPending(current).jobs // bản sao mới, không đụng dữ liệu gốc
  const byWo = {}
  jobs.forEach((j) => woKey(j.woNumber) && (byWo[woKey(j.woNumber)] = j))
  const stats = { matchedJobs: 0, addedJobs: 0, addedActs: 0, dupActs: 0, completed: 0 }
  incoming.forEach((src) => {
    const j = normJob(src)
    const k = woKey(j.woNumber)
    const keep = k && byWo[k]
    if (!keep) {
      jobs.push(j)
      if (k) byWo[k] = j
      stats.addedJobs++
      stats.addedActs += j.actions.length
      return
    }
    if (isIncomplete(keep) && isDone(j)) stats.completed++
    ;['woStatus', 'woType', 'model', 'jobDescription', 'territory', 'city', 'ftHost', 'ftSupport', 'startDate'].forEach((f) => j[f] && (keep[f] = j[f]))
    if (j.serials.length) keep.serials = j.serials
    const added = addNewActs(keep.actions, j.actions)
    stats.addedActs += added
    stats.dupActs += j.actions.length - added
    keep.actions.sort(byDateDesc)
    stats.matchedJobs++
  })
  return { jobs, stats }
}

export function lastImportLabel(li) {
  if (!li || !li.at) return ''
  return `Import ${fmtStamp(li.at)} · +${+li.added || 0} line mới · ${+li.completed || 0} Incomplete→Completed`
}

// ---------- Điểm khôi phục (restore points) ----------
// Lưu ở cloud `pending_jobs_rp` = { points: [{ id, at, reason, n, jobs }] }, tối đa 10 điểm, mới nhất đầu.

export const RP_MAX = 10

/** Thời điểm theo giờ VN: dd-mm-yyyy hh:mm:ss */
export function fmtStamp(iso) {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return String(iso || '')
  const o = {}
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  })
    .formatToParts(d)
    .forEach((p) => p.type !== 'literal' && (o[p.type] = p.value))
  return `${o.day}-${o.month}-${o.year} ${o.hour}:${o.minute}:${o.second}`
}

export function rpLabel(reason) {
  const r = String(reason || '').toLowerCase()
  if (r.includes('import')) return 'Trước import Excel'
  if (r.includes('clear')) return 'Trước xóa data'
  if (r.includes('add-job')) return 'Trước thêm job'
  if (r.includes('del-job')) return 'Trước xóa job'
  if (r.includes('restore')) return 'Trước restore'
  if (r.includes('action')) return 'Trước sửa action'
  if (r.includes('shrink')) return 'Trước khi data giảm'
  if (r.includes('edit') || r.includes('save') || r.includes('input')) return 'Trước chỉnh sửa'
  return reason || 'Restore point'
}

/** Lấy danh sách job từ nhiều dạng lưu (chuỗi JSON, {_json}, mảng, {jobs}, {pending_jobs}) */
export function extractJobs(raw) {
  if (!raw) return null
  try {
    if (typeof raw === 'string') raw = JSON.parse(raw)
    if (raw && typeof raw._json === 'string') raw = JSON.parse(raw._json)
  } catch {
    return null
  }
  if (Array.isArray(raw)) return normPending({ jobs: raw }).jobs
  if (raw && raw.jobs != null) return normPending({ jobs: raw.jobs }).jobs
  if (raw && raw.pending_jobs != null) return extractJobs(raw.pending_jobs)
  return null
}

export function normPoint(p) {
  if (!p || typeof p !== 'object') return null
  const jobs = extractJobs(p)
  if (!jobs || !jobs.length) return null
  return { id: String(p.id || p.at || 'rp_' + Date.now()), at: String(p.at || ''), reason: String(p.reason || 'edit'), n: jobs.length, jobs }
}

/** Dữ liệu `pending_jobs_rp` (dạng {points} hoặc mảng) → danh sách điểm hợp lệ */
export function readPoints(raw) {
  const pts = raw && Array.isArray(raw.points) ? raw.points : Array.isArray(raw) ? raw : []
  return pts.map(normPoint).filter(Boolean)
}

/**
 * Thêm điểm khôi phục chụp `currentJobs`. Trả về danh sách điểm mới, hoặc null nếu bỏ qua
 * (không có job, hoặc giống hệt điểm mới nhất).
 */
export function addPoint(points, currentJobs, reason) {
  if (!currentJobs || !currentJobs.length) return null
  const jobs = JSON.parse(JSON.stringify(currentJobs))
  const first = points[0]
  if (first && first.n === jobs.length && JSON.stringify(first.jobs) === JSON.stringify(jobs)) return null
  const now = Date.now()
  const point = { id: `rp_${now}_${Math.random().toString(36).slice(2, 7)}`, at: new Date(now).toISOString(), reason: reason || 'edit', n: jobs.length, jobs }
  return [point, ...points].slice(0, RP_MAX)
}

/** Gộp điểm từ nhiều nguồn (bỏ trùng id), sắp: nhiều WO trước, rồi mới trước (giống bản cũ) */
export function mergePoints(...lists) {
  const by = {}
  lists.flat().forEach((p) => {
    if (p && (!by[p.id] || String(p.at) > String(by[p.id].at))) by[p.id] = p
  })
  return Object.values(by).sort((a, b) => b.n - a.n || String(b.at).localeCompare(String(a.at)))
}

// Bản cũ lưu thêm một bản điểm khôi phục ở máy (localStorage). v2 dùng khóa v2_ (không đụng mt4_).
const RP_LOCAL_KEY = 'v2_pending_jobs_rp'
export function loadLocalPoints() {
  try {
    return readPoints(JSON.parse(localStorage.getItem(RP_LOCAL_KEY) || 'null'))
  } catch {
    return []
  }
}
export function saveLocalPoints(points) {
  try {
    localStorage.setItem(RP_LOCAL_KEY, JSON.stringify({ points }))
  } catch {
    // đầy bộ nhớ trình duyệt → bỏ qua, bản trên cloud vẫn còn
  }
}
