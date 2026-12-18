// Logic thuần cho tab Sharepoint Job (không JSX). Cấu trúc dữ liệu giữ như bản cũ:
// sharepoint_jobs = { jobs: [job], iqyUrl }
// job = { id, soNumber, euAccount, jobDescription, assigned, plannedStart: 'yyyy-mm-dd', jobStatus: 'Pending'|'Completed',
//         actions: [{ id, date, person, content }], history: [{ ...action, deletedAt, deletedBy }], edits: [lịch sử sửa] }
// Trạng thái job do file Excel quyết định: job có trong file = Pending, không còn trong file = Completed.

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const newSjId = () => 'sj_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)

/** Date → yyyy-mm-dd theo giờ máy */
export function isoLocal(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

/**
 * Đọc ngày từ Excel/nhập tay → yyyy-mm-dd. Nhận: số ngày Excel, Date, '18-Dec-2026', '2026-12-18',
 * 'm/d/yyyy' (ngày > 12 thì hiểu là d/m/yyyy), bỏ phần giờ. Không đọc được → giữ nguyên chuỗi.
 */
export function parseDate(v) {
  if (v == null || v === '') return ''
  if (v instanceof Date && !isNaN(v)) return isoLocal(v)
  if (typeof v === 'number' && isFinite(v)) {
    const d = new Date(Date.UTC(1899, 11, 30))
    d.setUTCDate(d.getUTCDate() + Math.floor(v))
    return d.toISOString().slice(0, 10)
  }
  const s = String(v).trim().replace(/,.*/, '').replace(/\s+\d{1,2}:\d{2}(\s*[AP]M)?$/i, '').trim()
  let m = s.match(/^(\d{1,2})[-/ .]([A-Za-z]{3})[-/ .](\d{4})$/)
  if (m) {
    const mon = MONTHS.findIndex((x) => x.toLowerCase() === m[2].toLowerCase())
    if (mon >= 0) return m[3] + '-' + String(mon + 1).padStart(2, '0') + '-' + String(+m[1]).padStart(2, '0')
  }
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) return m[1] + '-' + String(+m[2]).padStart(2, '0') + '-' + String(+m[3]).padStart(2, '0')
  m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  if (m) {
    const a = +m[1]
    const b = +m[2]
    return a > 12
      ? m[3] + '-' + String(b).padStart(2, '0') + '-' + String(a).padStart(2, '0')
      : m[3] + '-' + String(a).padStart(2, '0') + '-' + String(b).padStart(2, '0')
  }
  return s
}

/** yyyy-mm-dd → dd-Mon-yyyy */
export function fmtDate(iso) {
  if (!iso) return ''
  const p = String(iso).slice(0, 10).split('-')
  if (p.length !== 3) return String(iso)
  const [y, m, d] = p.map(Number)
  if (!y || !m || !d) return String(iso)
  return String(d).padStart(2, '0') + '-' + MONTHS[m - 1] + '-' + y
}

/** Khóa so khớp SO Number: bỏ khoảng trắng, dấu phẩy thừa */
export const soKey = (so) => String(so || '').replace(/\s+/g, '').replace(/,+/g, ',').replace(/^,|,$/g, '')

export function normJob(j) {
  j = j || {}
  const act = (a) => ({ id: a.id || newSjId(), date: parseDate(a.date), person: a.person || '', content: a.content || '' })
  return {
    id: j.id || newSjId(),
    soNumber: String(j.soNumber || '').trim(),
    euAccount: j.euAccount || '',
    jobDescription: j.jobDescription || '',
    assigned: j.assigned || '',
    plannedStart: parseDate(j.plannedStart),
    jobStatus: j.jobStatus === 'Completed' ? 'Completed' : 'Pending',
    actions: Array.isArray(j.actions) ? j.actions.map(act) : [],
    history: Array.isArray(j.history)
      ? j.history.map((a) => ({ ...act(a), deletedAt: a.deletedAt || '', deletedBy: a.deletedBy || '' }))
      : [],
    edits: Array.isArray(j.edits) ? j.edits : [],
  }
}

export function normSharepoint(raw) {
  const d = raw && typeof raw === 'object' ? raw : {}
  const jobs = Array.isArray(d) ? d : Array.isArray(d.jobs) ? d.jobs : []
  return { jobs: jobs.map(normJob), iqyUrl: (!Array.isArray(d) && d.iqyUrl) || '' }
}

/**
 * Gộp danh sách job từ file vào dữ liệu đang có (theo SO Number):
 * - job cũ không còn trong file → Completed
 * - job có trong file → Pending, cập nhật EU Account / Description / Assigned / Start nếu file có giá trị khác
 * - SO mới → thêm job Pending. Action, lịch sử của job cũ giữ nguyên.
 */
export function mergeSharepoint(online, incoming) {
  const o = normSharepoint(online)
  const inc = normSharepoint(incoming)
  const stats = { matchedJobs: 0, addedJobs: 0, completedJobs: 0, updatedDesc: 0 }
  const inFile = new Set(inc.jobs.map((j) => soKey(j.soNumber)).filter(Boolean))
  o.jobs.forEach((j) => {
    const k = soKey(j.soNumber)
    if (k && !inFile.has(k) && j.jobStatus !== 'Completed') {
      j.jobStatus = 'Completed'
      stats.completedJobs++
    }
  })
  const bySo = {}
  o.jobs.forEach((j) => {
    const k = soKey(j.soNumber)
    if (k) bySo[k] = j
  })
  inc.jobs.forEach((j) => {
    const k = soKey(j.soNumber)
    const keep = k && bySo[k]
    if (keep) {
      keep.jobStatus = 'Pending'
      ;['euAccount', 'jobDescription', 'assigned', 'plannedStart'].forEach((f) => {
        if (j[f] != null && String(j[f]).trim() !== '' && String(j[f]) !== String(keep[f] || '')) {
          if (f === 'jobDescription') stats.updatedDesc++
          keep[f] = j[f]
        }
      })
      stats.matchedJobs++
      return
    }
    const nj = normJob({ ...j, jobStatus: 'Pending' })
    o.jobs.push(nj)
    if (k) bySo[k] = nj
    stats.addedJobs++
  })
  return { jobs: o.jobs, iqyUrl: inc.iqyUrl || o.iqyUrl || '', stats }
}

/* ---------- Đọc file Excel ---------- */

/** Chuẩn hóa tiêu đề cột (bỏ mã _x0020_, tiền tố ows của SharePoint) */
export const headerKey = (h) =>
  String(h || '').toLowerCase().replace(/_x00[0-9a-f]{2}_/gi, ' ').replace(/^ows[ _-]*/i, '').replace(/[^a-z0-9]+/g, ' ').trim()

/** Dòng tiêu đề → { soNumber, euAccount, jobDescription, assigned, plannedStart: chỉ số cột } */
export function mapColumns(header) {
  const map = {}
  header.forEach((h, idx) => {
    const k = headerKey(h)
    if (!k) return
    if ((k.includes('job') && k.includes('description')) || ['jobdescription', 'job desc', 'description', 'desc'].includes(k)) map.jobDescription = idx
    else if (k.includes('so number') || ['so', 'so no', 'so#', 'sales order', 'sonumber'].includes(k) || (k.includes('so') && k.includes('number')))
      map.soNumber = idx
    else if (k.includes('eu account') || k.includes('account name') || ['eu', 'customer', 'euaccount', 'eu account name'].includes(k)) map.euAccount = idx
    else if (k === 'assigned' || k.includes('assigned to') || k === 'assignee' || (k.includes('assign') && !k.includes('unassign'))) map.assigned = idx
    else if (k.includes('planned start') || k.includes('start date') || ['planned start date', 'start', 'plannedstart'].includes(k)) map.plannedStart = idx
  })
  if (map.jobDescription == null && header.length > 3) map.jobDescription = 3
  return map
}

/** Tìm dòng tiêu đề trong 10 dòng đầu */
export function findHeader(rows) {
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const map = mapColumns(rows[i] || [])
    if (map.soNumber != null || map.jobDescription != null || map.euAccount != null) return { idx: i, map }
  }
  return { idx: 0, map: mapColumns(rows[0] || []) }
}

/** Tên trong file → tên thành viên gần đúng (khớp hẳn, hoặc chứa nhau); không thấy → giữ nguyên */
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

/**
 * Các dòng của sheet (mảng mảng, ô thô) → { jobs } hoặc { error, header } khi không thấy cột SO / Description.
 * Bỏ dòng không có SO, Description lẫn EU Account.
 */
export function rowsToJobs(rows, members) {
  if (!rows || rows.length < 2) return { error: 'empty' }
  const { idx, map } = findHeader(rows)
  if (map.soNumber == null && map.jobDescription == null) return { error: 'nocols', header: (rows[idx] || []).slice(0, 8).join(' | ') }
  const jobs = []
  rows.slice(idx + 1).forEach((r) => {
    if (!r || !r.length) return
    const g = (k) => (map[k] == null ? '' : r[map[k]])
    const so = String(g('soNumber') ?? '').trim()
    const desc = String(g('jobDescription') ?? '').trim()
    const eu = String(g('euAccount') ?? '').trim()
    if (!so && !desc && !eu) return
    jobs.push(normJob({ soNumber: so, euAccount: eu, jobDescription: desc, assigned: matchMember(g('assigned'), members), plannedStart: g('plannedStart') }))
  })
  return { jobs }
}

/* ---------- Danh sách / lọc ---------- */

export const COLS = ['soNumber', 'jobStatus', 'jobDescription', 'euAccount', 'assigned', 'plannedStart']

/** Chữ hiển thị của một ô (dùng cho lọc cột) */
export function cellText(j, key) {
  if (key === 'plannedStart') return fmtDate(j.plannedStart)
  if (key === 'jobStatus') return j.jobStatus || 'Pending'
  return String(j[key] || '')
}

/** Giá trị khác nhau của một cột (gợi ý cho ô lọc) */
export function uniqueValues(jobs, key) {
  return [...new Set(jobs.map((j) => cellText(j, key)))].sort((a, b) => a.localeCompare(b, 'vi'))
}

/** Lọc (chỉ Pending, ô tìm, lọc từng cột chứa chữ) rồi sắp: Pending trước, Start mới nhất trước */
export function visibleJobs(jobs, { onlyPending, q, colFilter }) {
  const ql = String(q || '').toLowerCase()
  return jobs
    .filter((j) => {
      if (onlyPending && j.jobStatus === 'Completed') return false
      const colsOk = Object.entries(colFilter || {}).every(([k, f]) => !f || cellText(j, k).toLowerCase().includes(String(f).toLowerCase()))
      if (!colsOk) return false
      return !ql || [j.soNumber, j.euAccount, j.jobDescription, j.assigned, j.jobStatus].join(' ').toLowerCase().includes(ql)
    })
    .sort((a, b) => {
      const pa = a.jobStatus === 'Completed' ? 1 : 0
      const pb = b.jobStatus === 'Completed' ? 1 : 0
      return pa - pb || String(b.plannedStart || '').localeCompare(String(a.plannedStart || ''))
    })
}

/** Xóa action: chuyển sang history (ghi ai xóa, lúc nào) */
export function removeAction(job, actionId, who, at = new Date().toISOString()) {
  const a = (job.actions || []).find((x) => x.id === actionId)
  if (!a) return null
  return {
    actions: job.actions.filter((x) => x.id !== actionId),
    history: [{ id: a.id, date: a.date, person: a.person, content: a.content, deletedAt: at, deletedBy: who }, ...(job.history || [])],
  }
}
