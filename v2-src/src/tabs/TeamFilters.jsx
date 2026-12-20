// Thanh lọc SBU / Level / Category / 2nd Category / Người — dùng ở Tổng quan, Tiến độ, Chấm điểm, Gợi ý.
import { X } from 'lucide-react'
import { MultiFilter, Button } from '../ui/ui.jsx'
import { sbuColor, LEVELS } from '../data/normalize.js'
import { useT } from '../i18n/i18n.jsx'

export const EMPTY_FILTER = { sbu: [], lvl: [], cat: [], cat2: [], mem: [] }

export default function TeamFilters({ team, value, onChange, show = ['sbu', 'lvl', 'cat', 'cat2', 'mem'] }) {
  const t = useT()
  const f = value
  const set = (k, v) => onChange({ ...f, [k]: v, ...(k === 'cat' ? { cat2: [] } : {}) })
  const pool = team.flat.filter((s) => (!f.sbu.length || f.sbu.includes(s.sbu)) && (!f.lvl.length || f.lvl.includes(s.lvl)))
  const cats = [...new Set(pool.map((s) => s.cat).filter(Boolean))]
  const cat2s = [...new Set(pool.filter((s) => !f.cat.length || f.cat.includes(s.cat)).map((s) => s.cat2).filter(Boolean))]
  const any = Object.values(f).some((a) => a.length)
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {show.includes('sbu') && <MultiFilter label="SBU" items={team.sbus} selected={f.sbu} onChange={(v) => set('sbu', v)} colorOf={sbuColor} />}
      {show.includes('lvl') && <MultiFilter label="Level" items={LEVELS} selected={f.lvl} onChange={(v) => set('lvl', v)} />}
      {show.includes('cat') && <MultiFilter label="Category" items={cats} selected={f.cat} onChange={(v) => set('cat', v)} />}
      {show.includes('cat2') && (cat2s.length > 0 || f.cat2.length > 0) && (
        <MultiFilter label="2nd Category" items={cat2s} selected={f.cat2} onChange={(v) => set('cat2', v)} />
      )}
      {show.includes('mem') && <MultiFilter label={t('Người')} items={team.members} selected={f.mem} onChange={(v) => set('mem', v)} />}
      {any && (
        <Button size="sm" variant="ghost" icon={X} onClick={() => onChange(EMPTY_FILTER)}>
          {t('Bỏ lọc')}
        </Button>
      )}
    </div>
  )
}
