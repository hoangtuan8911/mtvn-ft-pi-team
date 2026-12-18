// Logic thuần cho tab Issues (không JSX). Giữ đúng cấu trúc dữ liệu bản cũ:
// issues = { version: 2, settings: { case_types, activity_types }, customers: { [tênKH]: { cases: { [caseId]: case } } } }
// case = { title, case_type, status: 'Pending'|'Fixed', created_at: 'yyyy-mm-dd', case_link, devices[], activities[], edit_log[] }
// activity = { id, date, activity, activity_type, wo_number, pic, lead_time, result, image_url, images[], applies_to[],
//              task_done, done_date, lead_delta_days }
// Không import normalize.js (file đó nạp JSON, node --test không chạy được) → hằng số mặc định chép lại ở đây,
// giống DEFAULT_ISSUES trong normalize.js.

export const CASE_TYPES = ['Inbound Call', 'Customer Support', 'Other']
export const ACTIVITY_TYPES = ['Remote Support', 'Onsite', 'Depot', 'Email to factory', 'Follow', 'Other']
export const NO_TITLE = '(Không có tiêu đề)'
export const OVERDUE_DAYS = 7 // case Pending tạo quá 7 ngày = quá hạn

export const newIssueId = () => 'iss_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)

export function emptyIssues() {
  return { version: 2, settings: { case_types: [...CASE_TYPES], activity_types: [...ACTIVITY_TYPES] }, customers: {} }
}

/** Bản sao sâu + điền mặc định (giống normIssues bản cũ). Dùng bản sao này để sửa rồi lưu. */
export function normIssues(raw) {
  const d = raw && typeof raw === 'object' && !Array.isArray(raw) ? JSON.parse(JSON.stringify(raw)) : emptyIssues()
  if (!d.settings || typeof d.settings !== 'object') d.settings = {}
  if (!Array.isArray(d.settings.case_types) || !d.settings.case_types.length) d.settings.case_types = [...CASE_TYPES]
  if (!Array.isArray(d.settings.activity_types) || !d.settings.activity_types.length) d.settings.activity_types = [...ACTIVITY_TYPES]
  if (!d.customers || typeof d.customers !== 'object' || Array.isArray(d.customers)) d.customers = {}
  d.version = 2
  return d
}

/* ---------- Ngày tháng ---------- */

/** 'yyyy-mm-dd...' hoặc 'dd/mm/yyyy' → mốc UTC (ms) của ngày đó; không đọc được → null */
export function parseDay(s) {
  if (!s) return null
  const t = String(s).trim()
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3])
  m = t.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/)
  if (m) return Date.UTC(+m[3], +m[2] - 1, +m[1])
  const d = Date.parse(t)
  return isNaN(d) ? null : d
}

/** Hôm nay theo giờ máy, dạng yyyy-mm-dd */
export function localToday(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

/** Số ngày từ a đến b (b - a) */
export function daysBetween(a, b) {
  const x = parseDay(a)
  const y = parseDay(b)
  return x == null || y == null ? null : Math.round((y - x) / 864e5)
}

/** yyyy-mm-dd hoặc dd/mm/yyyy → dd-mm-yyyy để hiển thị */
export function fmtDay(s) {
  if (!s) return ''
  const t = String(s).trim()
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) return String(+m[3]).padStart(2, '0') + '-' + String(+m[2]).padStart(2, '0') + '-' + m[1]
  m = t.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/)
  if (m) return String(+m[1]).padStart(2, '0') + '-' + String(+m[2]).padStart(2, '0') + '-' + m[3]
  return t
}

/* ---------- Case ---------- */

export const caseLink = (k) => (k && (k.case_link || k.folder_path)) || ''

/** Case Pending tạo quá 7 ngày */
export function isCaseOverdue(k, now = Date.now()) {
  if (!k || k.status === 'Fixed') return false
  const t = Date.parse(k.created_at || '')
  return !!t && now - t > OVERDUE_DAYS * 864e5
}

/** Bộ lọc trạng thái: all | pending | overdue | done */
export function caseMatches(k, filter, now = Date.now()) {
  if (!k) return false
  if (filter === 'done') return k.status === 'Fixed'
  if (filter === 'pending') return k.status !== 'Fixed' && !isCaseOverdue(k, now)
  if (filter === 'overdue') return isCaseOverdue(k, now)
  return true
}

/** Đếm case theo trạng thái trên toàn bộ dữ liệu */
export function countCases(issues, now = Date.now()) {
  const c = { all: 0, pending: 0, overdue: 0, done: 0 }
  Object.values(issues.customers || {}).forEach((cu) =>
    Object.values((cu && cu.cases) || {}).forEach((k) => {
      c.all++
      if (k.status === 'Fixed') c.done++
      else if (isCaseOverdue(k, now)) c.overdue++
      else c.pending++
    }),
  )
  return c
}

/** Tên khách hàng (sắp xếp vi) khớp ô tìm (tên hoặc bất kỳ nội dung nào) và có ít nhất 1 case khớp bộ lọc */
export function customerNames(issues, q, filter, now = Date.now()) {
  const ql = String(q || '').toLowerCase()
  return Object.keys(issues.customers || {})
    .sort((a, b) => a.localeCompare(b, 'vi'))
    .filter((nm) => {
      const cu = issues.customers[nm] || {}
      if (ql && !(nm.toLowerCase().includes(ql) || JSON.stringify(cu).toLowerCase().includes(ql))) return false
      if (filter === 'all') return true
      return Object.values(cu.cases || {}).some((k) => caseMatches(k, filter, now))
    })
}

/** Các case của một khách hàng khớp bộ lọc, mới tạo lên đầu → [[id, case]] */
export function casesOf(customer, filter, now = Date.now()) {
  return Object.entries((customer && customer.cases) || {})
    .filter(([, k]) => caseMatches(k, filter, now))
    .sort((a, b) => String(b[1].created_at || '').localeCompare(String(a[1].created_at || '')))
}

/** Chuẩn hóa danh sách thiết bị khi lưu case */
export function normDevices(list) {
  return (list || []).map((d) => ({
    device_id: d.device_id || newIssueId(),
    device: d.device || 'N/A',
    serial: d.serial || 'N/A',
    status: d.status === 'Fixed' ? 'Fixed' : 'Pending',
  }))
}

/** Từ bản nháp form case → các trường lưu. Mọi thiết bị Fixed thì case tự thành Fixed (giống bản cũ). */
export function casePatchFromDraft(draft) {
  const devices = normDevices(draft.devices)
  let status = draft.status === 'Fixed' ? 'Fixed' : 'Pending'
  if (devices.length && devices.every((d) => d.status === 'Fixed')) status = 'Fixed'
  return {
    title: String(draft.title || '').trim() || NO_TITLE,
    case_type: draft.case_type || 'Other',
    status,
    case_link: String(draft.case_link || '').trim(),
    devices,
  }
}

/* ---------- Activity ---------- */

export function actImages(ac) {
  const a = Array.isArray(ac && ac.images) ? ac.images.filter(Boolean) : []
  if (ac && ac.image_url && !a.includes(ac.image_url)) a.push(ac.image_url)
  return a
}

/** Activity mới (trước khi người dùng điền) */
export function newActivity(issues, pic) {
  return {
    id: newIssueId(),
    date: localToday(),
    activity: '',
    activity_type: issues.settings.activity_types[0] || 'Other',
    wo_number: '',
    pic: pic || '',
    lead_time: '',
    result: '',
    image_url: '',
    images: [],
    applies_to: [],
    task_done: false,
    done_date: '',
  }
}

/** Các trường thay đổi khi đánh dấu xong / mở lại (lưu số ngày sớm/muộn so với lead-time) */
export function donePatch(ac, done, today = localToday()) {
  return {
    task_done: done,
    done_date: done ? today : '',
    lead_delta_days: done && ac.lead_time ? daysBetween(ac.lead_time, today) : null,
  }
}

/**
 * Tình trạng so với lead-time (hạn) của activity.
 * state: '' (không có hạn) | early | ontime | late (đã xong) | left | today | overdue (chưa xong); days = số ngày (dương)
 */
export function leadInfo(ac, today = localToday()) {
  if (!ac || !ac.lead_time) return { has: false, overdue: false, done: false, delta: null, state: '', days: 0 }
  const done = !!ac.task_done
  const end = done ? ac.done_date || ac.date || today : today
  let delta = daysBetween(ac.lead_time, end)
  if (done && ac.lead_delta_days != null && ac.lead_delta_days !== '') delta = Number(ac.lead_delta_days)
  const overdue = !done && delta != null && delta > 0
  let state = ''
  if (delta != null) {
    if (done) state = delta < 0 ? 'early' : delta === 0 ? 'ontime' : 'late'
    else state = delta < 0 ? 'left' : delta === 0 ? 'today' : 'overdue'
  }
  return { has: true, overdue, done, delta, state, days: delta == null ? 0 : Math.abs(delta) }
}

/** Activity mới nhất lên đầu (theo ngày) */
export const sortActivities = (list) => (list || []).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))

/* ---------- Nhập file JSON cũ (Đồng bộ dữ liệu cũ) ---------- */

/** Làm sạch một khách hàng từ file cũ (app TKB desktop): bỏ folder_path, điền trường thiếu */
export function stripTkb(cust) {
  const c = JSON.parse(JSON.stringify(cust || {}))
  delete c.folder_path
  const cases = c.cases || {}
  Object.keys(cases).forEach((id) => {
    const k = cases[id] || {}
    k.case_link = k.case_link || k.folder_path || ''
    k.edit_log = Array.isArray(k.edit_log) ? k.edit_log : []
    k.devices = normDevices(k.devices)
    k.activities = (k.activities || []).map((a) => ({
      id: a.id || newIssueId(),
      date: a.date || '',
      activity: a.activity || '',
      activity_type: a.activity_type || 'Other',
      wo_number: a.wo_number || '',
      pic: a.pic || '',
      lead_time: a.lead_time || '',
      result: a.result || '',
      applies_to: Array.isArray(a.applies_to) ? a.applies_to : [],
      task_done: !!a.task_done,
      done_date: a.done_date || '',
    }))
    k.status = k.status === 'Fixed' ? 'Fixed' : 'Pending'
    k.title = k.title || NO_TITLE
    k.case_type = k.case_type || k.type || 'Other'
    cases[id] = k
  })
  c.cases = cases
  return c
}

/** File JSON cũ có thể là {customers, settings} hoặc {issues, settings} */
export function issuesFromFile(raw) {
  if (raw && raw.issues && !raw.customers) return { version: 2, settings: raw.settings || {}, customers: raw.issues }
  return raw
}

/** Gộp: dữ liệu đang online được giữ, chỉ thêm loại / khách hàng / case / thiết bị / activity chưa có */
export function mergeIssuesOnlineFirst(online, incoming) {
  const o = normIssues(online)
  const inc = normIssues(incoming)
  inc.settings.case_types.forEach((t) => t && !o.settings.case_types.includes(t) && o.settings.case_types.push(t))
  inc.settings.activity_types.forEach((t) => t && !o.settings.activity_types.includes(t) && o.settings.activity_types.push(t))
  Object.keys(inc.customers).forEach((name) => {
    const ic = stripTkb(inc.customers[name])
    if (!o.customers[name]) {
      o.customers[name] = ic
      return
    }
    const oc = o.customers[name]
    oc.cases = oc.cases || {}
    Object.keys(ic.cases || {}).forEach((cid) => {
      if (!oc.cases[cid]) {
        oc.cases[cid] = ic.cases[cid]
        return
      }
      const ocs = oc.cases[cid]
      const ics = ic.cases[cid]
      const devIds = new Set((ocs.devices || []).map((d) => d.device_id).filter(Boolean))
      ;(ics.devices || []).forEach((d) => d.device_id && !devIds.has(d.device_id) && (ocs.devices = [...(ocs.devices || []), d]))
      const actIds = new Set((ocs.activities || []).map((a) => a.id).filter(Boolean))
      ;(ics.activities || []).forEach((a) => a.id && !actIds.has(a.id) && (ocs.activities = [...(ocs.activities || []), a]))
    })
  })
  return o
}

/* ---------- Xuất Excel ---------- */

/** Hai bảng (mảng mảng) cho sheet Cases và Activities — cùng cột với bản cũ */
export function exportSheets(issues, now = Date.now(), today = localToday()) {
  const cases = [['Khách hàng', 'Case', 'Status', 'Type', 'Created', 'Overdue', 'Link', 'Thiết bị']]
  const acts = [['Khách hàng', 'Case', 'Ngày', 'Lead-time', 'Loại', 'PIC', 'WO', 'Nội dung', 'Kết quả', 'Done', 'Sớm/muộn (ngày)', 'Số ảnh']]
  Object.keys(issues.customers || {}).forEach((nm) => {
    Object.values((issues.customers[nm] && issues.customers[nm].cases) || {}).forEach((k) => {
      const dev = (k.devices || []).map((d) => (d.device || '') + '/' + (d.serial || '')).join('; ')
      cases.push([nm, k.title || '', k.status || '', k.case_type || '', k.created_at || '', isCaseOverdue(k, now) ? 'Yes' : '', caseLink(k), dev])
      ;(k.activities || []).forEach((ac) => {
        const li = leadInfo(ac, today)
        acts.push([
          nm, k.title || '', fmtDay(ac.date), fmtDay(ac.lead_time), ac.activity_type || '', ac.pic || '', ac.wo_number || '',
          ac.activity || '', ac.result || '', ac.task_done ? 'Yes' : '', li.delta == null ? '' : li.delta, actImages(ac).length,
        ])
      })
    })
  })
  return { cases, acts }
}
