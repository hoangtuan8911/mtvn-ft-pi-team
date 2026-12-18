// Heatmap: bảng điểm từng skill × từng người theo đợt chấm mới nhất có điểm, tô màu theo thang điểm chung.
// Lọc theo SBU / Level / Category / 2nd Category. Chỉ đọc (cfg, sessions, scores). Khóa quyền: heatmap (không có gì để sửa).
import { useState } from 'react'
import { Grid3x3 } from 'lucide-react'
import { Card, Empty } from '../ui/ui.jsx'
import { useTeam, filterSkills, scoreOf } from '../lib/team.js'
import { scoreColor, scoreBg } from '../lib/scores.js'
import { sbuColor } from '../data/normalize.js'
import { useT } from '../i18n/i18n.jsx'
import TeamFilters, { EMPTY_FILTER } from './TeamFilters.jsx'
import { ScaleLegend } from './Dashboard.jsx'

// Dòng tiêu đề nhóm khi SBU / Level / Category / 2nd Category đổi so với dòng trước
const groupOf = (s) => [s.sbu, s.lvl, s.cat, s.cat2].join('|')

export default function Heatmap() {
  const t = useT()
  const team = useTeam()
  const [f, setF] = useState(EMPTY_FILTER)
  const sess = team.latest
  const sc = (sess && team.scores[sess.id]) || {}
  const rows = filterSkills(team.flat, f)
  const members = team.members

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <TeamFilters team={team} value={f} onChange={setF} show={['sbu', 'lvl', 'cat', 'cat2']} />
        {sess && (
          <span className="text-xs text-slate-500">
            {t('Theo đợt chấm')}: <b className="text-slate-700">{sess.label || sess.id}</b> · {sess.date}
          </span>
        )}
      </div>
      <ScaleLegend />

      {!sess ? (
        <Card>
          <Empty icon={Grid3x3}>{t('Chưa có điểm')}</Empty>
        </Card>
      ) : (
        <Card bodyClass="p-0">
          <div className="overflow-auto max-h-[75vh]">
            <table className="text-xs border-collapse w-full">
              <thead className="sticky top-0 z-20 bg-white">
                <tr>
                  <th className="sticky left-0 z-30 bg-white p-2 text-left border-b border-slate-200 min-w-40 sm:min-w-64 text-slate-600">Skill</th>
                  {members.map((m) => (
                    <th key={m} title={m} className="p-2 border-b border-slate-200 text-center min-w-16 font-semibold text-slate-700 whitespace-nowrap">
                      {m.split(' ')[0]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((s, i) => {
                  const newGroup = i === 0 || groupOf(rows[i - 1]) !== groupOf(s)
                  const newSbu = i === 0 || rows[i - 1].sbu !== s.sbu
                  const c = sbuColor(s.sbu)
                  return [
                    newGroup && (
                      <tr key={'g-' + s.key}>
                        <td colSpan={members.length + 1} className="px-2 py-1 font-bold" style={{ background: c + '18', color: c, borderTop: `2px solid ${c}` }}>
                          <span className="sticky left-2">
                            {newSbu && `[${s.sbu}] `}
                            {s.lvl} · {s.cat}
                            {s.cat2 && ` · ${s.cat2}`}
                          </span>
                        </td>
                      </tr>
                    ),
                    <tr key={s.key} className="hover:bg-slate-50">
                      <td className="sticky left-0 z-10 bg-white p-2 border-b border-slate-100 text-slate-600">{s.item}</td>
                      {members.map((m) => {
                        const v = scoreOf(sc, m, s.key)
                        return (
                          <td key={m} className="p-1 border-b border-slate-100 text-center">
                            <div className="rounded font-bold py-0.5 tabular-nums" style={{ background: scoreBg(v), color: scoreColor(v) }}>
                              {v ?? '—'}
                            </div>
                          </td>
                        )
                      })}
                    </tr>,
                  ]
                })}
              </tbody>
            </table>
            {!rows.length && <Empty>{t('Không có skill nào khớp bộ lọc.')}</Empty>}
          </div>
        </Card>
      )}
    </div>
  )
}
