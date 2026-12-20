// Tổng quan: điểm kỹ năng và thái độ của từng người theo đợt chấm mới nhất có điểm.
import { useState } from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { Wrench, HeartHandshake, ClipboardList, Zap } from 'lucide-react'
import { Card, Segmented, Button, Empty, cx } from '../ui/ui.jsx'
import RadarChart from '../ui/RadarChart.jsx'
import { useTeam, filterSkills, avgOf, scoreOf, round, PEOPLE_COLORS } from '../lib/team.js'
import { AUTO_ATT, attScores } from '../lib/attAuto.js'
import { scoreColor, scoreBg, skillLabel, attLabel, fmt1, SCALE_LEGEND } from '../lib/scores.js'
import { sbuColor, ATT_GROUPS, avg } from '../data/normalize.js'
import { useNav } from '../lib/NavContext.jsx'
import { useT } from '../i18n/i18n.jsx'
import TeamFilters, { EMPTY_FILTER } from './TeamFilters.jsx'
import QuickScoreModal from './assess/QuickScoreModal.jsx'
import { useAuth } from '../lib/AuthContext.jsx'

const GROUP_COLOR = { cm: '#2563eb', gt: '#7c3aed', kl: '#ea580c' }
const tip = (v, n) => [v > 0 ? Number(v).toFixed(1) : '—', n]

export function ScaleLegend() {
  const t = useT()
  return (
    <div className="flex flex-wrap gap-1.5 text-[11px]">
      {SCALE_LEGEND.map((s) => (
        <span key={s.range} className="px-1.5 py-0.5 rounded font-medium" style={{ color: scoreColor(s.v), background: scoreBg(s.v) }}>
          {s.range} {t(s.label)}
        </span>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const t = useT()
  const { go } = useNav()
  const team = useTeam()
  const [f, setF] = useState(EMPTY_FILTER)
  const [skillView, setSkillView] = useState('radar')
  const [attView, setAttView] = useState('radar')
  const { can } = useAuth()
  const [quickFor, setQuickFor] = useState(null) // người đang chấm nhanh

  if (!team.sessions.length)
    return (
      <Card>
        <Empty icon={ClipboardList}>
          <p className="mb-3">{t('Chưa có đợt chấm điểm nào.')}</p>
          <Button variant="primary" onClick={() => go('assess')}>
            {t('Chấm điểm lần đầu')}
          </Button>
        </Empty>
      </Card>
    )

  const sess = team.latest
  const sc = (sess && team.scores[sess.id]) || {}
  const people = f.mem.length ? f.mem : team.members
  const sbus = f.sbu.length ? f.sbu : team.sbus
  const lvls = f.lvl.length ? f.lvl : team.levels
  const skills = filterSkills(team.flat, f)
  const keysWhere = (pred) => skills.filter(pred).map((s) => s.key)

  const radar = sbus.map((sbu) => {
    const row = { sbu }
    const keys = keysWhere((s) => s.sbu === sbu)
    people.forEach((p) => (row[p] = round(avgOf(sc, p, keys), 2) || 0))
    return row
  })
  const byLevel = lvls.map((lvl) => {
    const row = { lvl }
    const keys = keysWhere((s) => s.lvl === lvl)
    people.forEach((p) => (row[p] = round(avgOf(sc, p, keys), 2) || 0))
    return row
  })
  const personSkill = people.map((p) => {
    const row = { name: p, avg: round(avgOf(sc, p, skills.map((s) => s.key))) }
    sbus.forEach((sbu) => (row[sbu] = round(avgOf(sc, p, keysWhere((s) => s.sbu === sbu)))))
    return row
  })
  const perSkill = skills.map((s) => {
    const row = { skill: s.item.length > 52 ? s.item.slice(0, 51) + '…' : s.item, sbu: s.sbu }
    people.forEach((p) => (row[p] = Number(scoreOf(sc, p, s.key) || 0)))
    return row
  })
  // Thái độ: mục chấm tay + 2 dòng tự tính từ skill (Chuyên môn skill, Job communication), tính ngang hàng
  const att = [...team.attItems, ...AUTO_ATT]
  const attOf = Object.fromEntries(people.map((p) => [p, attScores(sc, p, team.attItems, team.flat)]))
  const personAtt = people.map((p) => {
    const row = { name: p, avg: round(avg(att.map((a) => attOf[p][a.id]))) }
    att.forEach((a) => (row[a.id] = round(attOf[p][a.id])))
    // Cột chồng (thang 10): mỗi đoạn = điểm nhóm / 3, đỉnh cột = trung bình 3 nhóm
    ATT_GROUPS.forEach((g) => (row['g_' + g.id] = (avg(att.filter((a) => a.group === g.id).map((a) => attOf[p][a.id])) || 0) / 3))
    return row
  })
  // Radar chỉ 3 trục: điểm chung từng nhóm Chuyên môn / Giao tiếp / Kỷ luật (giống điểm nhóm trên thẻ từng người)
  const attRadar = ATT_GROUPS.map((g) => {
    const row = { item: t(g.label) }
    const items = att.filter((a) => a.group === g.id)
    people.forEach((p) => (row[p] = round(avg(items.map((a) => attOf[p][a.id]))) || 0))
    return row
  })

  return (
    <div className="space-y-3">
      {quickFor && <QuickScoreModal member={quickFor} onClose={() => setQuickFor(null)} />}
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <TeamFilters team={team} value={f} onChange={setF} />
        {sess && (
          <span className="text-xs text-slate-500">
            {t('Theo đợt chấm')}: <b className="text-slate-700">{sess.label || sess.id}</b> · {sess.date}
          </span>
        )}
      </div>

      {/* KỸ NĂNG */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Card title={t('Điểm kỹ năng từng người')} icon={Wrench} bodyClass="p-2">
          <div className="grid grid-cols-2 gap-2 lg:max-h-[560px] lg:overflow-auto">
            {personSkill.map((r) => (
              <div key={r.name} className="rounded-lg border border-slate-100 p-2" style={{ background: scoreBg(r.avg) + '80' }}>
                <div className="flex items-baseline justify-between gap-1">
                  <b className="text-xs text-slate-700 truncate" title={r.name}>
                    {r.name}
                  </b>
                  <span className="text-base font-black" style={{ color: scoreColor(r.avg) }}>
                    {fmt1(r.avg)}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mb-1">{t(skillLabel(r.avg))}</div>
                {sbus.map((sbu) => (
                  <div key={sbu} className="flex items-center gap-1 text-xs">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: sbuColor(sbu) }} />
                    <span className="flex-1 truncate text-slate-500">{sbu}</span>
                    <b className="tabular-nums" style={{ color: scoreColor(r[sbu]) }}>
                      {fmt1(r[sbu])}
                    </b>
                  </div>
                ))}
                {can('assess') && (
                  <button
                    type="button"
                    onClick={() => setQuickFor(r.name)}
                    className="mt-1.5 w-full flex items-center justify-center gap-1 rounded-md border border-brand-200 bg-white/70 py-1 text-[11px] font-medium text-brand-700 hover:bg-brand-50"
                  >
                    <Zap size={12} />
                    {t('Chấm nhanh')}
                  </button>
                )}
              </div>
            ))}
          </div>
        </Card>
        <Card
          className="lg:col-span-2"
          title={t('Kỹ năng')}
          icon={Wrench}
          actions={
            <Segmented
              size="sm"
              value={skillView}
              onChange={setSkillView}
              options={[
                { value: 'radar', label: 'Radar' },
                { value: 'level', label: 'Level' },
                { value: 'stack', label: t('Theo SBU') },
                { value: 'skills', label: t('Từng skill') },
              ]}
            />
          }
        >
          {skillView === 'radar' && <RadarChart data={radar} people={people} colors={PEOPLE_COLORS} angleKey="sbu" height={460} />}
          {skillView === 'level' && (
            <ResponsiveContainer width="100%" height={420}>
              <BarChart data={byLevel} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="lvl" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 10]} tickCount={6} tick={{ fontSize: 11 }} width={28} />
                <Tooltip formatter={tip} />
                <Legend wrapperStyle={{ fontSize: 11 }} iconSize={10} />
                {people.map((p, i) => (
                  <Bar key={p} dataKey={p} fill={PEOPLE_COLORS[i % PEOPLE_COLORS.length]} radius={[4, 4, 0, 0]} maxBarSize={32} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          )}
          {skillView === 'stack' && (
            <ResponsiveContainer width="100%" height={Math.max(260, people.length * 46 + 60)}>
              <BarChart data={personSkill} layout="vertical" margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" domain={[0, 10]} tickCount={6} tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={80} />
                <Tooltip formatter={tip} />
                <Legend wrapperStyle={{ fontSize: 11 }} iconSize={10} />
                {sbus.map((sbu) => (
                  <Bar key={sbu} dataKey={sbu} fill={sbuColor(sbu)} maxBarSize={22} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          )}
          {skillView === 'skills' && (
            <div className="max-h-[560px] overflow-auto pr-1">
              {sbus.map((sbu) => {
                const rows = perSkill.filter((r) => r.sbu === sbu)
                if (!rows.length) return null
                return (
                  <div key={sbu} className="mb-3 pb-2 border-b border-slate-100">
                    <div className="text-xs font-bold mb-1" style={{ color: sbuColor(sbu) }}>
                      {sbu} · {rows.length} {t('mục')}
                    </div>
                    <ResponsiveContainer width="100%" height={Math.max(88, rows.length * 34 + 28)}>
                      <BarChart data={rows} layout="vertical" margin={{ top: 2, right: 24, bottom: 2, left: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                        <XAxis type="number" domain={[0, 10]} tickCount={6} tick={{ fontSize: 10 }} />
                        <YAxis type="category" dataKey="skill" tick={{ fontSize: 11 }} width={180} interval={0} />
                        <Tooltip formatter={tip} />
                        {people.map((p, i) => (
                          <Bar key={p} dataKey={p} fill={PEOPLE_COLORS[i % PEOPLE_COLORS.length]} radius={[0, 4, 4, 0]} maxBarSize={12} />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )
              })}
            </div>
          )}
          <div className="mt-2">
            <ScaleLegend />
          </div>
        </Card>
      </div>

      {/* THÁI ĐỘ */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Card title={t('Thái độ từng người (CM · GT · KL)')} icon={HeartHandshake} bodyClass="p-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 lg:max-h-[560px] lg:overflow-auto">
            {personAtt.map((r) => (
              <div key={r.name} className="rounded-lg border border-slate-100 p-2" style={{ background: scoreBg(r.avg) + '80' }}>
                <div className="flex items-baseline justify-between gap-1">
                  <b className="text-xs text-slate-700 truncate">{r.name}</b>
                  <span className="text-base font-black" style={{ color: scoreColor(r.avg) }}>
                    {fmt1(r.avg)}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mb-1">{t(attLabel(r.avg))}</div>
                {ATT_GROUPS.map((g) => {
                  const items = att.filter((a) => a.group === g.id)
                  const gAvg = avg(items.map((a) => r[a.id]))
                  return (
                    <div key={g.id} className="mb-1">
                      {/* Dòng nhóm: điểm trung bình nhóm to và đậm hơn điểm chi tiết */}
                      <div
                        className="flex items-center justify-between rounded px-1.5 py-0.5 mt-1"
                        style={{ background: GROUP_COLOR[g.id] + '14', borderLeft: '3px solid ' + GROUP_COLOR[g.id] }}
                      >
                        <span className="text-[11px] font-bold uppercase" style={{ color: GROUP_COLOR[g.id] }}>
                          {t(g.label)}
                        </span>
                        <span className="text-sm font-black tabular-nums" style={{ color: scoreColor(gAvg) }}>
                          {fmt1(gAvg)}
                        </span>
                      </div>
                      {items.map((a) => (
                        <div key={a.id} className="flex items-center gap-1 text-xs pl-2.5 pr-1.5">
                          <span className={cx('flex-1 truncate', a.auto ? 'text-teal-700 italic' : 'text-slate-500')} title={a.desc}>
                            {a.label}
                          </span>
                          <b className="tabular-nums" style={{ color: scoreColor(r[a.id]) }}>
                            {fmt1(r[a.id])}
                          </b>
                        </div>
                      ))}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </Card>
        <Card
          className="lg:col-span-2"
          title={t('Thái độ & Hành vi')}
          icon={HeartHandshake}
          actions={
            <Segmented size="sm" value={attView} onChange={setAttView} options={[{ value: 'radar', label: 'Radar' }, { value: 'bar', label: t('Điểm') }]} />
          }
        >
          {attView === 'radar' ? (
            <RadarChart data={attRadar} people={people} colors={PEOPLE_COLORS} angleKey="item" height={460} />
          ) : (
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={personAtt} margin={{ top: 8, right: 16, bottom: 30, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" interval={0} angle={-12} textAnchor="end" height={40} tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 10]} tickCount={6} tick={{ fontSize: 11 }} width={28} />
                <Tooltip formatter={(v) => (Number(v) * 3).toFixed(1) + ' /10'} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {ATT_GROUPS.map((g, i) => (
                  <Bar key={g.id} dataKey={'g_' + g.id} stackId="att" name={t(g.label)} fill={GROUP_COLOR[g.id]} radius={i === 2 ? [4, 4, 0, 0] : 0} maxBarSize={44} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          )}
          <div className="text-xs text-slate-500 mt-2">{t('Thái độ')}: 0–4 {t('Rất tệ')} · 5–6 {t('Trung bình')} · 7–8 {t('Tốt')} · 9–10 {t('Rất tốt')}</div>
        </Card>
      </div>
    </div>
  )
}
