// Logic thuần cho tab Job Note.
// Mỗi ghi chú: { id: 'jn_<time>', [colId]: giá trị } — các cột lấy từ cấu hình cột.
// Cấu hình cột (tên, kiểu nhập, option) lưu theo trình duyệt ở localStorage 'v2_jn_cfg'
// (bản cũ dùng 'mt4_jn_cfg' — v2 không đọc khóa đó, nên lần đầu mở sẽ về mặc định).

export const CFG_KEY = 'v2_jn_cfg'
export const COL_TYPES = ['text', 'textarea', 'dropdown', 'date']

export const DEFAULT_CFG = {
  columns: [
    { id: 'sbu', label: 'SBU', type: 'dropdown', options: ['Metal Detector', 'Checkweigher', 'X-ray', 'TNL'] },
    {
      id: 'jobtype', label: 'Loại Job', type: 'dropdown',
      options: ['Installation', 'Performance Verification', 'Preventive Maintenance', 'Troubleshooting', 'Other'],
    },
    { id: 'note', label: 'Lưu ý', type: 'textarea', options: [] },
    { id: 'remark', label: 'Remark', type: 'text', options: [] },
  ],
}

export function loadCfg() {
  try {
    const c = JSON.parse(localStorage.getItem(CFG_KEY) || 'null')
    if (c && Array.isArray(c.columns) && c.columns.length) return c
  } catch {}
  return DEFAULT_CFG
}
export function storeCfg(c) {
  try {
    localStorage.setItem(CFG_KEY, JSON.stringify(c))
  } catch {}
}

/* Sửa cấu hình cột — đều trả về cấu hình mới */
const mapCol = (cfg, id, fn) => ({ ...cfg, columns: cfg.columns.map((c) => (c.id === id ? fn(c) : c)) })
export const setColField = (cfg, id, field, val) => mapCol(cfg, id, (c) => ({ ...c, [field]: val }))
export function addOption(cfg, id, opt) {
  const v = String(opt || '').trim()
  return v ? mapCol(cfg, id, (c) => ({ ...c, options: [...(c.options || []), v] })) : cfg
}
export const removeOption = (cfg, id, opt) => mapCol(cfg, id, (c) => ({ ...c, options: (c.options || []).filter((o) => o !== opt) }))
/** Lấy danh sách SBU từ cây skill làm option cho cột sbu */
export const syncSbu = (cfg, sbus) => mapCol(cfg, 'sbu', (c) => ({ ...c, options: [...sbus] }))

/** Ghi chú trống: cột ngày điền sẵn hôm nay */
export function blankNote(cols) {
  const n = {}
  cols.forEach((c) => (n[c.id] = c.type === 'date' ? new Date().toISOString().slice(0, 10) : ''))
  return n
}

/**
 * Lọc: q tìm trong mọi cột; filterCol + filterVal ('all' = không lọc) so khớp không phân biệt hoa thường.
 */
export function filterNotes(notes, cols, q, filterCol, filterVal) {
  const s = String(q || '').toLowerCase()
  return notes.filter((n) => {
    const okQ = !s || cols.some((c) => String(n[c.id] || '').toLowerCase().includes(s))
    const okF = filterVal === 'all' || !filterCol || String(n[filterCol.id] || '').toLowerCase() === String(filterVal).toLowerCase()
    return okQ && okF
  })
}
