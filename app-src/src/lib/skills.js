/** Flatten skills tree → list of { sbu, lvl, cat, item, key } */

export function flattenSkills(skills) {
  const out = []
  if (!skills || typeof skills !== 'object') return out
  for (const [sbu, levels] of Object.entries(skills)) {
    for (const [lvl, cats] of Object.entries(levels || {})) {
      for (const [cat, items] of Object.entries(cats || {})) {
        for (const item of items || []) {
          const key = [sbu, lvl, cat, item].join('||')
          out.push({ sbu, lvl, cat, item, key })
        }
      }
    }
  }
  return out
}

export function attitudeKey(id) {
  return `attitude||${id}`
}

export function avg(nums) {
  const list = (nums || []).map(Number).filter((n) => Number.isFinite(n))
  if (!list.length) return null
  return list.reduce((a, b) => a + b, 0) / list.length
}

export function scoreColor(v) {
  if (v == null || v === '') return '#94a3b8'
  const n = Number(v)
  if (n <= 4) return '#ef4444'
  if (n <= 6) return '#eab308'
  if (n <= 8) return '#22c55e'
  return '#15803d'
}

export function scoreLabel(v) {
  if (v == null || v === '') return 'Chưa chấm'
  const n = Number(v)
  if (n <= 4) return 'Rất tệ'
  if (n <= 6) return 'Trung bình'
  if (n <= 8) return 'Tốt'
  return 'Rất tốt'
}

/** Category → CM / GT heuristic (for later Level→Attitude merge) */
export function categoryPillar(cat, item = '') {
  const text = `${cat} ${item}`.toLowerCase()
  if (/train|đào tạo|giao tiếp|customer|khách|handover|bàn giao/.test(text)) return 'gt'
  return 'cm'
}
