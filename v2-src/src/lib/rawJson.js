// Ghép các nhánh đọc riêng lẻ thành một file JSON của cả database, không cần dựng một chuỗi khổng lồ.
// leaves: [[path, text]] — path dạng 'backups/hist/abc', text là JSON của nhánh đó (đúng như REST trả về).
// Trả về mảng mảnh chuỗi, nối lại là JSON hợp lệ; đưa thẳng vào new Blob(parts).
export function rawJsonParts(leaves) {
  const root = {}
  for (const [path, text] of leaves) {
    if (text == null || text === 'null') continue // nhánh rỗng thì bỏ, giống Firebase
    const segs = path.split('/')
    let node = root
    for (const s of segs.slice(0, -1)) node = node[s] ||= {}
    node[segs[segs.length - 1]] = { text }
  }
  const parts = []
  const emit = (node) => {
    if (typeof node.text === 'string') return parts.push(node.text)
    parts.push('{')
    Object.keys(node).forEach((k, i) => {
      parts.push((i ? ',' : '') + JSON.stringify(k) + ':')
      emit(node[k])
    })
    parts.push('}')
  }
  emit(root)
  return parts
}

// Thống kê lịch sử sao lưu backups/hist từ danh sách khóa (khóa = thời điểm ISO, '.' đổi thành '_',
// vd '2026-12-18T12:46:09_123Z'). Trả về { count, first, last, recent } — recent = số bản trong 24 giờ trước `now`.
const histTime = (k) => Date.parse(String(k).replace(/_(\d{3}Z)$/, '.$1'))

export function histStats(keys, now = Date.now()) {
  const times = keys.map(histTime).filter((x) => !Number.isNaN(x)).sort((a, b) => a - b)
  return {
    count: keys.length,
    first: times.length ? new Date(times[0]) : null,
    last: times.length ? new Date(times[times.length - 1]) : null,
    recent: times.filter((x) => x > now - 86400000 && x <= now).length,
  }
}

/** Các khóa backups/hist cần xóa để chỉ giữ `keep` bản mới nhất. Khóa không đọc được thời điểm thì giữ lại (không xóa). */
export function histToDelete(keys, keep = 10) {
  const dated = keys.filter((k) => !Number.isNaN(histTime(k))).sort((a, b) => histTime(b) - histTime(a))
  return dated.slice(keep)
}
