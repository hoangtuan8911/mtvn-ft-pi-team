// 2 dòng thái độ tự tính từ điểm skill (anh Nick chốt 18/12/2026):
//  - "Chuyên môn skill" (nhóm Chuyên môn) = 0.5×TB Expert + 0.3×TB Advance + 0.2×TB Basic, bỏ skill gắn nhãn Giao tiếp.
//  - "Job communication" (nhóm Giao tiếp) = TB các skill gắn nhãn Giao tiếp (cfg.skillComm).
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
  { id: 'auto_comm', group: 'gt', label: 'Job communication', desc: 'Tự tính: trung bình các skill gắn nhãn Giao tiếp', auto: true },
]

/** "Chuyên môn skill": điểm TB từng level × hệ số, bỏ skill Giao tiếp. Level chưa chấm = 0. Chưa chấm skill nào → null. */
export function skillProScore(sc, member, flat) {
  const pro = flat.filter((s) => !s.comm)
  if (avgOf(sc, member, pro.map((s) => s.key)) == null) return null
  return LEVELS.reduce((sum, l) => sum + LEVEL_WEIGHT[l] * (avgOf(sc, member, pro.filter((s) => s.lvl === l).map((s) => s.key)) || 0), 0)
}

/** "Job communication": TB các skill gắn nhãn Giao tiếp; chưa chấm skill nào → null (không tính 0). */
export const commScore = (sc, member, flat) => avgOf(sc, member, flat.filter((s) => s.comm).map((s) => s.key))

/** Điểm mọi mục thái độ của một người, kể cả 2 dòng tự tính: { id: điểm } */
export function attScores(sc, member, attItems, flat) {
  const o = {}
  attItems.forEach((a) => (o[a.id] = scoreOf(sc, member, 'attitude||' + a.id)))
  o.auto_skill = skillProScore(sc, member, flat)
  o.auto_comm = commScore(sc, member, flat)
  return o
}
