export const newId = (prefix = 'id') => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
export const nowIso = () => new Date().toISOString()
export const today = () => new Date().toISOString().slice(0, 10)

/** Lịch sử sửa (giống ehPush bản cũ): mới nhất lên đầu, giữ 120 dòng. */
export function pushEdit(list, who, what) {
  const a = Array.isArray(list) ? list.slice() : []
  a.unshift({ at: new Date().toISOString().replace('T', ' ').slice(0, 19), who: who || '—', what: String(what || 'sửa') })
  return a.slice(0, 120)
}

/** dd-mm-yyyy hh:mm theo giờ máy */
export function fmtDateTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d)) return String(iso)
  const p = (n) => String(n).padStart(2, '0')
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`
}
