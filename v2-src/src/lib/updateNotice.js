// Chọn các mục ghi chú cập nhật cần hiện (logic thuần, có test).
// seen: id đã xem trên máy này. Chưa xem lần nào → chỉ hiện bản mới nhất. Đã xem bản cũ → hiện các bản mới hơn nó.
export function unseenUpdates(log, seen) {
  if (!log.length || log[0].id === seen) return []
  const i = seen ? log.findIndex((e) => e.id === seen) : -1
  return i > 0 ? log.slice(0, i) : [log[0]]
}
