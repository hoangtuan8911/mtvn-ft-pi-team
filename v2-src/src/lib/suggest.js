// Logic thuần cho tab Gợi ý (không React) — viết lại từ SuggestPanel bản cũ.
// sc = điểm của một đợt chấm: { member: { skillKey: điểm } }.
// skill = { sbu, lvl, cat, cat2, item, key } (từ flattenSkills).

/** Ngưỡng "cần training": điểm dưới mức này. */
export const WEAK_BELOW = 7

/** Điểm dạng số, hoặc null nếu trống / không phải số. */
export function numScore(sc, member, key) {
  const v = sc && sc[member] ? sc[member][key] : null
  if (v == null || v === '' || isNaN(Number(v))) return null
  return Number(v)
}

/** Nhãn skill: thêm SBU · Level khi đang xem nhiều SBU hoặc nhiều Level; thêm 2nd Category nếu có. */
export function skillTitle(sk, multi) {
  const base = multi ? `${sk.item} · ${sk.sbu} · ${sk.lvl}` : sk.item
  return sk.cat2 ? `${base} · ${sk.cat2}` : base
}

/** Xếp người theo điểm một skill, cao → thấp (bỏ người chưa có điểm). */
export function rankBySkill(sc, people, key) {
  return people
    .map((name) => ({ name, score: numScore(sc, name, key) }))
    .filter((r) => r.score != null)
    .sort((a, b) => b.score - a.score)
}

/** Xếp người theo TỔNG điểm các skill đã chọn, cao → thấp. */
export function rankByTotal(sc, people, keys) {
  return people
    .map((name) => {
      let sum = 0
      let cnt = 0
      keys.forEach((k) => {
        const v = numScore(sc, name, k)
        if (v != null) {
          sum += v
          cnt++
        }
      })
      return { name, score: cnt ? sum : null, cnt }
    })
    .filter((r) => r.score != null)
    .sort((a, b) => b.score - a.score)
}

/** Gợi ý hướng đào tạo theo điểm. */
export function trainingTip(score) {
  if (score == null) return ''
  if (score <= 2) return 'Training cơ bản'
  if (score <= 4) return 'Training + hỗ trợ'
  if (score <= 6) return 'Improve / coaching'
  return 'Improve lên Độc lập'
}

/** Các skill dưới ngưỡng của một người, điểm thấp → cao. */
export function weakSkills(sc, member, skills) {
  return skills
    .map((sk) => {
      const score = numScore(sc, member, sk.key)
      return score != null && score < WEAK_BELOW ? { ...sk, score } : null
    })
    .filter(Boolean)
    .sort((a, b) => a.score - b.score)
}

/** Nhóm skill yếu theo SBU (A→Z) → Level (theo thứ tự levels). */
export function groupWeak(rows, levels) {
  const by = {}
  rows.forEach((sk) => {
    by[sk.sbu] = by[sk.sbu] || {}
    ;(by[sk.sbu][sk.lvl] = by[sk.sbu][sk.lvl] || []).push(sk)
  })
  return Object.keys(by)
    .sort()
    .map((sbu) => {
      const lvls = levels.filter((l) => by[sbu][l]).concat(Object.keys(by[sbu]).filter((l) => !levels.includes(l)))
      return { sbu, levels: lvls.map((lvl) => ({ lvl, items: by[sbu][lvl].slice().sort((a, b) => a.score - b.score) })) }
    })
}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

/**
 * Chế độ Training: mỗi người một thẻ các skill yếu, xếp người yếu nhất lên đầu,
 * kèm tóm tắt "skill nóng" (nhiều người cùng yếu, tối đa 8).
 */
export function trainingPlan(sc, people, skills, levels) {
  const cards = people
    .map((name) => {
      const weak = weakSkills(sc, name, skills)
      return { name, weak, groups: groupWeak(weak, levels), worst: weak.length ? weak[0].score : null, avgWeak: mean(weak.map((w) => w.score)) }
    })
    .filter((p) => p.weak.length)
    .sort((a, b) => a.worst - b.worst || a.avgWeak - b.avgWeak)

  const hot = {}
  cards.forEach((p) =>
    p.weak.forEach((sk) => {
      const h = (hot[sk.key] = hot[sk.key] || { ...sk, count: 0, min: 99 })
      h.count++
      h.min = Math.min(h.min, sk.score)
    }),
  )
  return {
    cards,
    hot: Object.values(hot)
      .sort((a, b) => b.count - a.count || a.min - b.min)
      .slice(0, 8),
    totalWeak: cards.reduce((a, p) => a + p.weak.length, 0),
  }
}

/** Hiện điểm: số nguyên giữ nguyên, số lẻ làm tròn 1 chữ số. */
export function fmtScore(v) {
  if (v == null || isNaN(v)) return ''
  return Number.isInteger(v) ? String(v) : (Math.round(v * 10) / 10).toFixed(1)
}
