// 2 dòng thái độ tự tính từ điểm skill (anh Nick chốt 18/12/2026):
//  - "Chuyên môn skill" (nhóm Chuyên môn) = 0.5×TB Expert + 0.3×TB Advance + 0.2×TB Basic, bỏ skill gắn nhãn Giao tiếp.
//  - "Job communication" (nhóm Giao tiếp) = 0.6×TB skill Giao tiếp Expert + 0.4×TB skill Giao tiếp Basic/Advance (cfg.skillComm).
//  Cả hai: phần chưa chấm tính 0; chưa chấm skill nào trong nhóm → trống (null).
// sc = { tên: { khóa: điểm } } ; flat = danh sách skill từ flattenSkills (có s.comm).
import { avg, LEVELS } from '../data/normalize.js'

const scoreOf = (sc, member, key) => {
  const v = sc && sc[member] && sc[member][key]
  return v === undefined || v === '' ? null : v
}
const avgOf = (sc, member, keys) => avg(keys.map((k) => scoreOf(sc, member, k)))

export const LEVEL_WEIGHT = { Basic: 0.2, Advance: 0.3, Expert: 0.5 }
export const AUTO_ATT = [
  { id: 'auto_skill', group: 'cm', label: 'Chuyên môn skill', desc: 'Tự tính: 0.5×Expert + 0.3×Advance + 0.2×Basic', auto: true },
  { id: 'auto_comm', group: 'gt', label: 'Job communication', desc: 'Tự tính: 0.6×Expert + 0.4×Basic/Advance của skill Giao tiếp', auto: true },
]

/** "Chuyên môn skill": điểm TB từng level × hệ số, bỏ skill Giao tiếp. Level chưa chấm = 0. Chưa chấm skill nào → null. */
export function skillProScore(sc, member, flat) {
  const pro = flat.filter((s) => !s.comm)
  if (avgOf(sc, member, pro.map((s) => s.key)) == null) return null
  return LEVELS.reduce((sum, l) => sum + LEVEL_WEIGHT[l] * (avgOf(sc, member, pro.filter((s) => s.lvl === l).map((s) => s.key)) || 0), 0)
}

/** "Job communication": skill gắn nhãn Giao tiếp, 0.6×TB Expert + 0.4×TB Basic/Advance; phần chưa chấm = 0; chưa chấm skill nào → null. */
export function commScore(sc, member, flat) {
  const comm = flat.filter((s) => s.comm)
  if (avgOf(sc, member, comm.map((s) => s.key)) == null) return null
  const part = (pred) => avgOf(sc, member, comm.filter(pred).map((s) => s.key)) || 0
  return 0.6 * part((s) => s.lvl === 'Expert') + 0.4 * part((s) => s.lvl !== 'Expert')
}

/** Điểm mọi mục thái độ của một người, kể cả 2 dòng tự tính: { id: điểm } */
export function attScores(sc, member, attItems, flat) {
  const o = {}
  attItems.forEach((a) => (o[a.id] = scoreOf(sc, member, 'attitude||' + a.id)))
  o.auto_skill = skillProScore(sc, member, flat)
  o.auto_comm = commScore(sc, member, flat)
  return o
}
