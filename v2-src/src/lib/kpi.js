// Logic thuần cho tab KPI. Cấu trúc một KPI (giữ như bản cũ):
//   { id, name, target, unit, period: 'month'|'quarter', higher, weight, year,
//     months: { [tháng 1–12]: { [thành viên]: số liệu } },
//     scores: { [tháng]: { [thành viên]: điểm 0–10 } },
//     batchNotes: { [tháng]: 'ghi chú' }, createdAt }

export const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
export const MONTH_LABEL = (m) => 'T' + m
export const QUARTER_LABEL = (qi) => 'Q' + (qi + 1)

export function num(v) {
  if (v === '' || v == null) return null
  const n = Number(v)
  return isNaN(n) ? null : n
}

/** Lấy object con (theo tháng) an toàn */
export function bag(obj, m) {
  const v = obj && obj[m]
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
}

export const pct = (actual, target) => (actual == null || target == null || !target ? null : (actual / target) * 100)

export function weightOf(k) {
  const w = Number(k.weight)
  return !isNaN(w) && w > 0 ? w : 0
}

export function avgVals(vals) {
  const a = vals.filter((v) => v != null && !isNaN(v))
  return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null
}

/** Các tháng thuộc kỳ đang xem. mode: month | quarter | year ; mon: 1–12 */
export function periodMonths(mode, mon) {
  if (mode === 'month') return [mon]
  if (mode === 'quarter') {
    const qi = Math.floor((mon - 1) / 3)
    return [qi * 3 + 1, qi * 3 + 2, qi * 3 + 3]
  }
  return MONTHS
}

/** Trung bình của một người qua các tháng; field = 'months' (số liệu) | 'scores' (điểm) */
export function memberAvg(k, field, person, ms) {
  return avgVals(ms.map((m) => {
    const b = bag(k[field], m)
    return b[person] != null ? Number(b[person]) : null
  }))
}

/** Trung bình cả team trong một tháng */
export function teamAvg(k, field, m, members) {
  const b = bag(k[field], m)
  return avgVals(members.map((p) => (b[p] != null ? Number(b[p]) : null)))
}

/** Ghi một ô (số liệu hoặc điểm). Ô rỗng → xóa khóa; tháng rỗng → xóa tháng. */
export function setCell(k, field, m, person, val) {
  const root = { ...(k[field] || {}) }
  const row = { ...bag(root, m) }
  if (val === '' || val == null) delete row[person]
  else row[person] = Number(val)
  if (!Object.keys(row).length) delete root[m]
  else root[m] = row
  return { ...k, [field]: root }
}

export function setBatchNote(k, m, val) {
  const notes = { ...(k.batchNotes || {}) }
  if (!val) delete notes[m]
  else notes[m] = val
  return { ...k, batchNotes: notes }
}

/**
 * Tự tính điểm cả team cho một tháng từ số liệu:
 * cao hơn = tốt: số liệu / target ; thấp hơn = tốt: target / số liệu. Điểm = tỉ lệ × 10, giới hạn 0–10, làm tròn 0.1.
 */
export function autoScoreMonth(k, m, members) {
  const mb = bag(k.months, m)
  const sb = { ...bag(k.scores, m) }
  members.forEach((p) => {
    const a = mb[p]
    if (a == null || k.target == null || !k.target) return
    const r = k.higher !== false ? Number(a) / k.target : k.target / Math.max(Number(a), 0.0001)
    sb[p] = Math.max(0, Math.min(10, Math.round(r * 10 * 10) / 10))
  })
  return { ...k, scores: { ...(k.scores || {}), [m]: sb } }
}

/** Điểm tổng có trọng số: Σ(điểm × trọng số) / Σ trọng số (bỏ KPI chưa có điểm hoặc trọng số 0) */
export function weightedScore(list, person, ms) {
  let tw = 0
  let acc = 0
  list.forEach((k) => {
    const sc = memberAvg(k, 'scores', person, ms)
    const w = weightOf(k)
    if (sc == null || !w) return
    tw += w
    acc += sc * w
  })
  return tw ? acc / tw : null
}

/** % đạt target trung bình có trọng số */
export function weightedPct(list, person, ms) {
  let tw = 0
  let acc = 0
  list.forEach((k) => {
    const p0 = pct(memberAvg(k, 'months', person, ms), k.target)
    const w = weightOf(k)
    if (p0 == null || !w) return
    tw += w
    acc += p0 * w
  })
  return tw ? acc / tw : null
}

export function newKpi(form, year) {
  return {
    id: 'kpi_' + Date.now(),
    name: form.name.trim(),
    target: num(form.target),
    unit: (form.unit || '').trim(),
    period: form.period || 'month',
    higher: !!form.higher,
    weight: num(form.weight) != null ? num(form.weight) : 0,
    year,
    months: {},
    scores: {},
    batchNotes: {},
    createdAt: new Date().toISOString().slice(0, 10),
  }
}

/** KPI không ghi năm thì hiện ở mọi năm (như bản cũ) */
export const kpisOfYear = (list, yr) => list.filter((k) => (k.year || yr) === yr)

export function yearList(list, yr) {
  const ys = new Set([new Date().getFullYear(), yr])
  list.forEach((k) => k.year && ys.add(k.year))
  return [...ys].sort((a, b) => b - a)
}

/** Màu % target: ≥100 xanh, ≥80 vàng, thấp hơn đỏ */
export const pctColor = (p) => (p == null ? '#9ca3af' : p >= 100 ? '#15803d' : p >= 80 ? '#ca8a04' : '#ef4444')
