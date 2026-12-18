// Logic thuần cho tab Tiến độ (không React) — viết lại từ k5 / Me bản cũ.
// scores = { sessId: { member: { skillKey: điểm } } }.

const mean = (xs) => {
  const a = xs.filter((v) => v != null && v !== '' && !isNaN(Number(v))).map(Number)
  return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null
}

/** Điểm TB của một người trong một đợt, trên danh sách skill keys. */
export function memberAvg(scores, sid, member, keys) {
  const sc = scores && scores[sid] && scores[sid][member]
  return sc ? mean(keys.map((k) => sc[k])) : null
}

/** Điểm TB của nhóm = TB các điểm TB từng người (người chưa có điểm bị bỏ qua). */
export function teamAvg(scores, sid, people, keys) {
  return mean(people.map((m) => memberAvg(scores, sid, m, keys)))
}

/** Thay đổi giữa đợt đầu và đợt cuối: { d, dir: 'up' | 'down' | 'flat' } hoặc null. */
export function delta(first, last) {
  if (first == null || last == null) return null
  const d = last - first
  return { d, dir: d > 0.05 ? 'up' : d < -0.05 ? 'down' : 'flat' }
}

/** Làm tròn 1 chữ số để vẽ biểu đồ (null giữ nguyên). */
export const r1 = (v) => (v == null ? null : parseFloat(v.toFixed(1)))

/** Xóa một đợt chấm: bỏ khỏi danh sách và xóa điểm của nó. Trả về dữ liệu mới (không sửa dữ liệu cũ). */
export function removeSession(sessions, scores, id) {
  const nextScores = { ...scores }
  delete nextScores[id]
  return { sessions: sessions.filter((s) => s.id !== id), scores: nextScores }
}
