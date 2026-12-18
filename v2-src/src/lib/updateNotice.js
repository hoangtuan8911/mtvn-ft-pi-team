// Chọn các mục ghi chú cập nhật cần hiện (logic thuần, có test). log: mới nhất ở đầu.
// seen: id mới nhất đã xem trên máy này. Chỉ hiện mục có id lớn hơn seen (id so sánh theo chữ, dạng ngày giờ).
// Chưa xem lần nào → chỉ hiện mục mới nhất.
export function unseenUpdates(log, seen) {
  if (!log.length) return []
  if (!seen) return [log[0]]
  return log.filter((e) => e.id > seen)
}
