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
