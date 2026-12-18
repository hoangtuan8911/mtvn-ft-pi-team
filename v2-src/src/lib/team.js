// Tính toán dùng chung cho các tab nhóm Đội ngũ.
import { useMemo } from 'react'
import { useData } from '../data/DataContext.jsx'
import { flattenSkills, bestSession, avg, LEVELS } from '../data/normalize.js'

export const PEOPLE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#ef4444', '#84cc16']

export function useTeam() {
  const { data } = useData()
  const { cfg, sessions, scores } = data
  return useMemo(() => {
    const flat = flattenSkills(cfg.skills, cfg.skillCat2, cfg.skillComm)
    const sorted = [...sessions].sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.id).localeCompare(String(b.id)))
    return {
      members: cfg.members,
      skills: cfg.skills,
      skillCat2: cfg.skillCat2,
      sbus: Object.keys(cfg.skills),
      levels: LEVELS,
      attItems: cfg.attItems,
      flat,
      sessions: sorted,
      scores,
      latest: bestSession(sessions, scores),
    }
  }, [cfg, sessions, scores])
}

/** Lọc danh sách skill theo bộ lọc (mảng rỗng = tất cả). */
export function filterSkills(flat, f) {
  return flat.filter(
    (s) =>
      (!f.sbu?.length || f.sbu.includes(s.sbu)) &&
      (!f.lvl?.length || f.lvl.includes(s.lvl)) &&
      (!f.cat?.length || f.cat.includes(s.cat)) &&
      (!f.cat2?.length || f.cat2.includes(s.cat2)),
  )
}

export const scoreOf = (sc, member, key) => {
  const v = sc && sc[member] && sc[member][key]
  return v === undefined || v === '' ? null : v
}
export const avgOf = (sc, member, keys) => avg(keys.map((k) => scoreOf(sc, member, k)))
export const round = (v, d = 1) => (v == null ? null : parseFloat(Number(v).toFixed(d)))

