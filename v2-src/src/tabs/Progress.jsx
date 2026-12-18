// Tiến độ: điểm kỹ năng trung bình qua các đợt chấm (theo người, toàn đội, SBU, Level) và bảng chi tiết từng đợt.
// Lọc SBU / Level / Người. Dữ liệu: cfg, sessions, scores.
// Khóa quyền: progress = được XÓA đợt chấm (xóa khỏi sessions và xóa điểm của nó khỏi scores, có hỏi xác nhận).
import { useState } from 'react'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { TrendingUp, TrendingDown, MoveRight, Trash2, ClipboardList, Table2 } from 'lucide-react'
import { Card, Segmented, Badge, Empty, IconButton, ViewOnlyNote, confirmDo, cx } from '../ui/ui.jsx'
import { useTeam, PEOPLE_COLORS } from '../lib/team.js'
import { scoreColor, fmt1 } from '../lib/scores.js'
import { sbuColor } from '../data/normalize.js'
import { useData } from '../data/DataContext.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { useNotify } from '../lib/notify.js'
import { memberAvg, teamAvg, delta, r1, removeSession } from '../lib/progress.js'
import { useT } from '../i18n/i18n.jsx'
import TeamFilters, { EMPTY_FILTER } from './TeamFilters.jsx'

const CYCLE_COLOR = { Plan: '#3b82f6', Do: '#f59e0b', Check: '#8b5cf6', Action: '#10b981' }
const LEVEL_COLORS = ['#3b82f6', '#10b981', '#f59e0b']
const tipFmt = (v, n) => [v != null ? Number(v).toFixed(1) + '/10' : '—', n]
const shortLabel = (s) => String(s.label || s.id).slice(0, 12)

export default function Progress() {
  const t = useT()
  const team = useTeam()
  const { data, save } = useData()
  const { can, who } = useAuth()
  const { notify } = useNotify()
  const canEdit = can('progress')
  const [f, setF] = useState(EMPTY_FILTER) // dùng sbu / lvl / mem
  const [cols, setCols] = useState('sbu') // cột của bảng chi tiết: theo SBU hoặc theo người

  const sessions = team.sessions // đã sắp theo ngày
  const scores = team.scores
  if (!sessions.length)
    return (
      <Card>
        <Empty icon={ClipboardList}>{t('Chưa có đợt chấm điểm nào.')}</Empty>
      </Card>
    )

  const people = f.mem.length ? f.mem : team.members
  const sbus = f.sbu.length ? f.sbu : team.sbus
  const lvls = f.lvl.length ? f.lvl : team.levels
  const inLvl = (s) => !f.lvl.length || f.lvl.includes(s.lvl)
  const inSbu = (s) => !f.sbu.length || f.sbu.includes(s.sbu)
  const keys = team.flat.filter((s) => inSbu(s) && inLvl(s)).map((s) => s.key)
  const sbuKeys = (sbu) => team.flat.filter((s) => s.sbu === sbu && inLvl(s)).map((s) => s.key)
  const lvlKeys = (lvl) => team.flat.filter((s) => s.lvl === lvl && inSbu(s)).map((s) => s.key)
  const first = sessions[0].id
  const last = sessions[sessions.length - 1].id
  const note = [
    f.sbu.length ? f.sbu.join(', ') : t('Tất cả SBU'),
    f.lvl.length ? f.lvl.join(', ') : t('Tất cả Level'),
    f.mem.length ? f.mem.join(', ') : t('Toàn đội'),
  ].join(' · ')

  // Dữ liệu biểu đồ: mỗi đợt một điểm
  const personData = sessions.map((s) => {
    const row = { label: shortLabel(s) }
    people.forEach((p) => (row[p] = r1(memberAvg(scores, s.id, p, keys))))
    row.TB = r1(teamAvg(scores, s.id, people, keys))
    return row
  })
  const sbuData = sessions.map((s) => {
    const row = { label: shortLabel(s) }
    sbus.forEach((sbu) => (row[sbu] = r1(teamAvg(scores, s.id, people, sbuKeys(sbu)))))
    return row
  })
  const lvlData = sessions.map((s) => {
    const row = { label: shortLabel(s) }
    lvls.forEach((l) => (row[l] = r1(teamAvg(scores, s.id, people, lvlKeys(l)))))
    return row
  })
  const multi = sessions.length >= 2

  // Thẻ đầu trang: nhiều người → mỗi người một thẻ; một người → mỗi SBU một thẻ (đợt cuối so với đợt đầu)
  const tiles =
    people.length > 1
      ? people.map((p) => ({ id: p, name: p, a0: memberAvg(scores, first, p, keys), a1: memberAvg(scores, last, p, keys) }))
      : sbus.map((sbu) => ({ id: sbu, name: sbu, color: sbuColor(sbu), a0: teamAvg(scores, first, people, sbuKeys(sbu)), a1: teamAvg(scores, last, people, sbuKeys(sbu)) }))

  async function del(s) {
    if (!canEdit) return
    if (!confirmDo(t('Xóa đợt chấm "{name}"? Điểm số trong đợt này cũng sẽ bị xóa.', { name: s.label || s.id }))) return
    // Xóa trên dữ liệu gốc (data), không dùng bản đã sắp xếp
    const next = removeSession(data.sessions, data.scores, s.id)
    await save('sessions', next.sessions)
    await save('scores', next.scores)
    notify('progress', 'progress', 'Progress · Xóa session', `${who} đã xóa một session trên Progress`)
  }

  return (
    <div className="space-y-3">
      <ViewOnlyNote show={!canEdit}>{t('Chế độ xem — cần quyền Tiến độ để xóa đợt chấm')}</ViewOnlyNote>
      <TeamFilters team={team} value={f} onChange={setF} show={['sbu', 'lvl', 'mem']} />

      <div className={cx('grid gap-3 grid-cols-2', people.length > 1 ? 'md:grid-cols-5' : 'md:grid-cols-4')}>
        {tiles.map((x) => (
          <ProgressTile key={x.id} {...x} />
        ))}
      </div>

      {multi && people.length > 1 && (
        <ChartCard title={t('So sánh theo người')} note={note}>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={personData} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
              <YAxis domain={[0, 10]} tickCount={6} tick={{ fontSize: 10 }} width={28} />
              <Tooltip formatter={tipFmt} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {people.map((p, i) => {
                const idx = team.members.indexOf(p)
                return (
                  <Line key={p} type="monotone" dataKey={p} stroke={PEOPLE_COLORS[(idx >= 0 ? idx : i) % PEOPLE_COLORS.length]} strokeWidth={2.5} dot={{ r: 4 }} connectNulls />
                )
              })}
              <Line type="monotone" dataKey="TB" name={t('Trung bình')} stroke="#111827" strokeWidth={2} strokeDasharray="6 4" dot={false} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {multi && (
        <ChartCard title={people.length === 1 ? `${people[0]} — ${t('Tiến độ chung')}` : t('Toàn đội')} note={t('Điểm trung bình theo bộ lọc qua các đợt') + ' · ' + note}>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={personData} margin={{ top: 18, right: 16, bottom: 4, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
              <YAxis domain={[0, 10]} tickCount={6} tick={{ fontSize: 10 }} width={28} />
              <Tooltip formatter={tipFmt} />
              <Line
                type="monotone"
                dataKey="TB"
                name={t('Trung bình')}
                stroke="#3b82f6"
                strokeWidth={3}
                dot={{ r: 5, fill: '#3b82f6' }}
                connectNulls
                label={{ position: 'top', fontSize: 11, fill: '#3b82f6', formatter: (v) => (v != null ? Number(v).toFixed(1) : '') }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {multi && sbus.length > 1 && (
          <ChartCard title={t('Theo SBU')} note={note}>
            <SeriesChart data={sbuData} series={sbus.map((s) => [s, sbuColor(s)])} />
          </ChartCard>
        )}
        {multi && lvls.length > 1 && (
          <ChartCard title={t('Theo Level')} note={note}>
            <SeriesChart data={lvlData} series={lvls.map((l, i) => [l, LEVEL_COLORS[i % LEVEL_COLORS.length]])} />
          </ChartCard>
        )}
      </div>

      <Card
        title={t('Chi tiết từng đợt')}
        icon={Table2}
        bodyClass="p-0"
        actions={
          <Segmented
            size="sm"
            value={cols}
            onChange={setCols}
            options={[
              { value: 'sbu', label: t('Theo SBU') },
              { value: 'people', label: t('Theo người') },
            ]}
          />
        }
      >
        <div className="px-4 py-1.5 text-[11px] text-slate-400 border-b border-slate-100">{note}</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-xs text-slate-500">
                <th className="text-left px-3 py-2 font-medium min-w-48">{t('Đợt chấm')}</th>
                <th className="text-center px-3 py-2 font-medium">{t('Chung')}</th>
                {cols === 'sbu'
                  ? sbus.map((sbu) => (
                      <th key={sbu} className="text-center px-3 py-2 font-semibold whitespace-nowrap" style={{ color: sbuColor(sbu) }}>
                        {sbu}
                      </th>
                    ))
                  : people.map((p) => (
                      <th key={p} title={p} className="text-center px-3 py-2 font-semibold whitespace-nowrap text-slate-600">
                        {p.split(' ')[0]}
                      </th>
                    ))}
                {canEdit && <th className="w-10" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...sessions].reverse().map((s) => {
                const cells = cols === 'sbu' ? sbus.map((sbu) => teamAvg(scores, s.id, people, sbuKeys(sbu))) : people.map((p) => memberAvg(scores, s.id, p, keys))
                return (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {s.cycle && <Badge color={CYCLE_COLOR[s.cycle] || '#64748b'}>{s.cycle}</Badge>}
                        <span className="text-slate-700">{s.label || s.id}</span>
                        <span className="text-xs text-slate-400">{s.date}</span>
                      </div>
                      {s.note && <div className="text-[11px] text-slate-500 italic mt-0.5">{s.note}</div>}
                    </td>
                    <ScoreCell v={teamAvg(scores, s.id, people, keys)} />
                    {cells.map((v, i) => (
                      <ScoreCell key={i} v={v} />
                    ))}
                    {canEdit && (
                      <td className="px-2 text-center">
                        <IconButton icon={Trash2} title={t('Xóa đợt chấm')} className="hover:text-red-600 hover:bg-red-50" onClick={() => del(s)} />
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

/** Thẻ điểm đợt cuối + mũi tên tăng/giảm so với đợt đầu. */
function ProgressTile({ name, color, a0, a1 }) {
  const t = useT()
  const d = delta(a0, a1)
  const Icon = d && (d.dir === 'up' ? TrendingUp : d.dir === 'down' ? TrendingDown : MoveRight)
  return (
    <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-sm">
      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 truncate">
        {color && <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />}
        <span className="truncate">{name}</span>
      </div>
      <div className="text-2xl font-black mt-1" style={{ color: scoreColor(a1) }}>
        {fmt1(a1)}
      </div>
      <div className="text-[11px] text-slate-400">{t('/10 · đợt mới nhất')}</div>
      {d && (
        <div className={cx('mt-0.5 inline-flex items-center gap-1 text-xs font-semibold', d.dir === 'up' ? 'text-emerald-600' : d.dir === 'down' ? 'text-red-600' : 'text-slate-400')}>
          <Icon size={13} />
          {d.dir === 'up' ? '+' : d.dir === 'down' ? '−' : ''}
          {Math.abs(d.d).toFixed(1)} {t('so với đợt đầu')}
        </div>
      )}
    </div>
  )
}

function ScoreCell({ v }) {
  return (
    <td className="px-3 py-2 text-center font-bold tabular-nums" style={{ color: scoreColor(v) }}>
      {fmt1(v)}
    </td>
  )
}

function ChartCard({ title, note, children }) {
  return (
    <Card title={title} icon={TrendingUp}>
      <div className="text-[11px] text-slate-400 -mt-1 mb-2">{note}</div>
      {children}
    </Card>
  )
}

/** Biểu đồ đường nhiều chuỗi (SBU hoặc Level). series = [[dataKey, màu]]. */
function SeriesChart({ data, series }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="label" tick={{ fontSize: 10 }} />
        <YAxis domain={[0, 10]} tickCount={6} tick={{ fontSize: 10 }} width={28} />
        <Tooltip formatter={tipFmt} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        {series.map(([k, c]) => (
          <Line key={k} type="monotone" dataKey={k} stroke={c} strokeWidth={2} dot={{ r: 3 }} connectNulls />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
