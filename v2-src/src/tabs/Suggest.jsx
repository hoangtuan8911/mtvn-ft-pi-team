// Gợi ý: dùng điểm của đợt chấm mới nhất có điểm để
//  - Đi job: chọn skill → bảng màu kiểu Heatmap, cột người xếp theo tổng điểm (cao trái → thấp phải), có dòng Tổng;
//  - Training: mỗi người một thẻ các skill dưới 7, kèm tóm tắt người / skill cần ưu tiên.
// Chỉ đọc dữ liệu (cfg, sessions, scores); khách chưa đăng nhập cũng xem được.
// Khóa quyền: suggest (tab không có gì để sửa nên không cần chặn nút).
import { useEffect, useRef, useState } from 'react'
import { Wrench, Target, ChevronDown, ListChecks, ClipboardList, Users, Flame, PartyPopper } from 'lucide-react'
import { Card, Segmented, Select, Button, Empty } from '../ui/ui.jsx'
import { useTeam, scoreOf } from '../lib/team.js'
import { scoreColor, scoreBg } from '../lib/scores.js'
import { sbuColor } from '../data/normalize.js'
import { skillTitle, rankByTotal, trainingPlan, trainingTip, fmtScore, WEAK_BELOW } from '../lib/suggest.js'
import { useT } from '../i18n/i18n.jsx'
import TeamFilters, { EMPTY_FILTER } from './TeamFilters.jsx'
import { ScaleLegend } from './Dashboard.jsx'

export default function Suggest() {
  const t = useT()
  const team = useTeam()
  const [f, setF] = useState(EMPTY_FILTER) // chỉ dùng sbu / lvl / mem
  const [mode, setMode] = useState('job')
  const [cat, setCat] = useState('')
  const [cat2, setCat2] = useState('')
  const [picked, setPicked] = useState(null) // null = chọn tất cả skill đang lọc

  const sess = team.latest
  const sc = (sess && team.scores[sess.id]) || {}
  const people = f.mem.length ? f.mem : team.members
  // Lọc skill theo SBU / Level (Training dùng danh sách này), rồi thêm Category (Đi job)
  const flat = team.flat.filter((s) => (!f.sbu.length || f.sbu.includes(s.sbu)) && (!f.lvl.length || f.lvl.includes(s.lvl)))
  const cats = [...new Set(flat.map((s) => s.cat))]
  const cat2s = [...new Set(flat.filter((s) => !cat || s.cat === cat).map((s) => s.cat2).filter(Boolean))]
  const pool = flat.filter((s) => (!cat || s.cat === cat) && (!cat2 || s.cat2 === cat2))
  const keys = picked ?? pool.map((s) => s.key)
  const multi = f.sbu.length !== 1 || f.lvl.length !== 1 // xem nhiều SBU/Level → nhãn skill kèm SBU · Level
  const label = (key) => {
    const sk = team.flat.find((s) => s.key === key)
    return sk ? skillTitle(sk, multi) : key
  }

  // Đổi bộ lọc → chọn lại toàn bộ skill trong phạm vi mới (như bản cũ)
  const changeFilter = (v) => {
    if (v.sbu !== f.sbu || v.lvl !== f.lvl) {
      setCat('')
      setCat2('')
    }
    setF(v)
    setPicked(null)
  }
  const changeCat = (v) => {
    setCat(v)
    setCat2('')
    setPicked(null)
  }
  const changeCat2 = (v) => {
    setCat2(v)
    setPicked(null)
  }

  if (!sess)
    return (
      <Card>
        <Empty icon={ClipboardList}>{t('Chưa có đợt chấm điểm nào.')}</Empty>
      </Card>
    )

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            size="sm"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'job', label: t('Đi job'), icon: Wrench },
              { value: 'train', label: 'Training', icon: Target },
            ]}
          />
          <TeamFilters team={team} value={f} onChange={changeFilter} show={['sbu', 'lvl', 'mem']} />
        </div>
        <span className="text-xs text-slate-500">
          {t('Theo đợt chấm')}: <b className="text-slate-700">{sess.label || sess.id}</b> · {sess.date}
        </span>
      </div>

      {mode === 'job' ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              className="h-8 text-xs w-auto min-w-[150px]"
              value={cat}
              onChange={(e) => changeCat(e.target.value)}
              options={[{ value: '', label: 'Category: ' + t('Tất cả') }, ...cats]}
            />
            {(cat2s.length > 0 || cat2) && (
              <Select
                className="h-8 text-xs w-auto min-w-[170px]"
                value={cat2}
                onChange={(e) => changeCat2(e.target.value)}
                options={[{ value: '', label: '2nd Category: ' + t('Tất cả') }, ...cat2s]}
              />
            )}
            <SkillPicker pool={pool} keys={keys} onChange={setPicked} label={label} />
          </div>
          <p className="text-xs text-brand-700">{t('Chọn skill → cột người xếp theo tổng điểm, cao bên trái, thấp bên phải.')}</p>
          <JobRanking sc={sc} people={people} keys={keys} skillOf={(k) => team.flat.find((s) => s.key === k)} />
        </>
      ) : (
        <TrainingView plan={trainingPlan(sc, people, flat, team.levels)} />
      )}
    </div>
  )
}

/* ---------- Đi job: bảng màu kiểu Heatmap. Dòng = skill đã chọn, cột = người xếp theo tổng điểm (cao trái → thấp phải) ---------- */
const groupOf = (s) => [s.sbu, s.lvl, s.cat, s.cat2].join('|')
function JobRanking({ sc, people, keys, label, skillOf }) {
  const t = useT()
  if (!keys.length)
    return (
      <Card>
        <Empty icon={ListChecks}>{t('Chưa chọn skill nào — chọn SBU / Level / Category hoặc mở danh sách skill.')}</Empty>
      </Card>
    )
  const total = rankByTotal(sc, people, keys) // đã xếp cao → thấp, chỉ người có điểm
  const totalOf = Object.fromEntries(total.map((r) => [r.name, r]))
  const cols = [...total.map((r) => r.name), ...people.filter((p) => !totalOf[p])] // người chưa có điểm đứng cuối
  const rows = keys.map(skillOf).filter(Boolean)
  return (
    <>
      <ScaleLegend />
      <Card bodyClass="p-0">
        <div className="overflow-auto max-h-[75vh]">
          <table className="text-xs border-collapse w-full">
            <thead className="sticky top-0 z-20 bg-white">
              <tr>
                <th className="sticky left-0 z-30 bg-white p-2 text-left border-b border-slate-200 min-w-40 sm:min-w-64 text-slate-600">Skill</th>
                {cols.map((m) => (
                  <th key={m} title={m} className="p-2 border-b border-slate-200 text-center min-w-16 font-semibold text-slate-700 whitespace-nowrap">
                    {m.split(' ')[0]}
                  </th>
                ))}
              </tr>
              {/* Tổng điểm các skill đang chọn của từng người */}
              <tr className="bg-brand-50">
                <th className="sticky left-0 z-30 bg-brand-50 p-2 text-left border-b border-brand-200 font-bold text-brand-800">
                  {t('Tổng ({n} skill)', { n: keys.length })}
                </th>
                {cols.map((m) => (
                  <th key={m} className="p-2 border-b border-brand-200 text-center font-black text-brand-800 tabular-nums">
                    {totalOf[m] ? fmtScore(totalOf[m].score) : '—'}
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
                      <td colSpan={cols.length + 1} className="px-2 py-1 font-bold" style={{ background: c + '18', color: c, borderTop: `2px solid ${c}` }}>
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
                    {cols.map((m) => {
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
        </div>
      </Card>
    </>
  )
}

/** Danh sách skill có ô tick (chọn nhiều). */
function SkillPicker({ pool, keys, onChange, label }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])
  const text = !keys.length ? t('Chọn skill…') : keys.length === 1 ? label(keys[0]) : keys.length + ' skill'
  const toggle = (k) => onChange(keys.includes(k) ? keys.filter((x) => x !== k) : [...keys, k])
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        disabled={!pool.length}
        onClick={() => setOpen(!open)}
        className="h-8 px-2.5 text-xs border border-slate-300 rounded-lg bg-white inline-flex items-center gap-1 min-w-[10rem] max-w-[min(36rem,90vw)] disabled:opacity-50"
      >
        <span className="truncate">
          Skill: <b className="font-semibold">{text}</b>
        </span>
        <ChevronDown size={13} className="shrink-0 opacity-60 ml-auto" />
      </button>
      {open && (
        <div className="absolute z-50 mt-1 left-0 bg-white border border-slate-200 rounded-lg shadow-lg w-[min(36rem,92vw)] max-h-80 overflow-auto">
          <div className="flex gap-1 px-2 py-1.5 border-b border-slate-100 sticky top-0 bg-white">
            <Button size="sm" onClick={() => onChange(pool.map((s) => s.key))}>
              {t('Tất cả')}
            </Button>
            <Button size="sm" onClick={() => onChange([])}>
              {t('Bỏ chọn')}
            </Button>
          </div>
          {pool.map((s) => (
            <label key={s.key} className="flex items-start gap-2 px-3 py-1.5 text-xs hover:bg-slate-50 cursor-pointer">
              <input type="checkbox" className="mt-0.5 shrink-0" checked={keys.includes(s.key)} onChange={() => toggle(s.key)} />
              <span style={{ color: sbuColor(s.sbu) }}>{label(s.key)}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------- Training: skill dưới 7 của từng người ---------- */
function TrainingView({ plan }) {
  const t = useT()
  const { cards, hot, totalWeak } = plan
  return (
    <>
      <p className="text-xs text-red-600">{t('Mỗi người một thẻ: các skill dưới {n}, nhóm theo SBU → Level, điểm thấp lên trước.', { n: WEAK_BELOW })}</p>
      {!cards.length ? (
        <Card>
          <Empty icon={PartyPopper}>
            <span className="text-emerald-600">{t('Không ai có skill dưới 7 trong phạm vi đang lọc.')}</span>
          </Empty>
        </Card>
      ) : (
        <>
          <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))]">
            {cards.map((p) => (
              <PersonCard key={p.name} p={p} />
            ))}
          </div>

          <Card
            title={t('Tóm tắt — ưu tiên training')}
            icon={ClipboardList}
            actions={<span className="text-xs text-slate-500">{t('{p} người · {s} lượt skill dưới 7', { p: cards.length, s: totalWeak })}</span>}
            bodyClass="p-0"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 md:divide-x divide-y md:divide-y-0 divide-slate-100">
              <div className="p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 mb-2">
                  <Users size={13} /> {t('Người cần ưu tiên')}
                </div>
                <div className="space-y-1">
                  {cards.slice(0, 8).map((p, i) => (
                    <div key={p.name} className="flex items-center gap-2 text-xs">
                      <span className="text-slate-400 w-4">{i + 1}</span>
                      <span className="flex-1 font-medium text-slate-800 truncate">{p.name}</span>
                      <span className="text-slate-400">{p.weak.length} skill</span>
                      <b className="tabular-nums w-8 text-right" style={{ color: scoreColor(p.worst) }}>
                        {p.worst.toFixed(1)}
                      </b>
                    </div>
                  ))}
                </div>
              </div>
              <div className="p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 mb-2">
                  <Flame size={13} /> {t('Skill nóng (nhiều người yếu)')}
                </div>
                <div className="space-y-1.5">
                  {hot.map((sk, i) => (
                    <div key={sk.key} className="flex items-center gap-2 text-xs">
                      <span className="text-slate-400 w-4">{i + 1}</span>
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ background: sbuColor(sk.sbu) }} />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-slate-800 truncate">{sk.item}</div>
                        <div className="text-slate-400 truncate">
                          {sk.sbu} · {sk.lvl}
                        </div>
                      </div>
                      <span className="text-slate-500 shrink-0">{t('{n} người', { n: sk.count })}</span>
                      <b className="tabular-nums w-8 text-right" style={{ color: scoreColor(sk.min) }}>
                        {sk.min.toFixed(1)}
                      </b>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        </>
      )}
    </>
  )
}

/** Thẻ một người: skill yếu nhóm theo SBU → Level. */
function PersonCard({ p }) {
  const t = useT()
  return (
    <section className="bg-white rounded-xl border border-red-100 shadow-sm overflow-hidden flex flex-col">
      <header className="px-3 py-2 bg-red-50 border-b border-red-100 flex items-center justify-between gap-2">
        <div>
          <div className="text-sm font-bold text-slate-800">{p.name}</div>
          <div className="text-xs text-red-600">{t('{n} skill cần training', { n: p.weak.length })}</div>
        </div>
        <div className="text-right">
          <div className="text-lg font-black leading-none" style={{ color: scoreColor(p.worst) }}>
            {p.worst.toFixed(1)}
          </div>
          <div className="text-[11px] text-slate-400">{t('thấp nhất')}</div>
        </div>
      </header>
      <div className="flex-1 overflow-auto max-h-[340px]">
        {p.groups.map((g) => (
          <div key={g.sbu}>
            <div className="px-3 py-1.5 text-xs font-bold sticky top-0 z-10 bg-white border-l-[3px]" style={{ borderColor: sbuColor(g.sbu), color: sbuColor(g.sbu) }}>
              {g.sbu}
            </div>
            {g.levels.map((lv) => (
              <div key={lv.lvl}>
                <div className="px-3 py-1 text-[11px] font-semibold text-slate-500 bg-slate-50 border-y border-slate-100">Level · {lv.lvl}</div>
                {lv.items.map((sk) => (
                  <div key={sk.key} className="flex items-center gap-2 px-3 py-1.5 border-b border-slate-50">
                    <span className="flex-1 min-w-0 text-xs text-slate-800 truncate" title={sk.item}>
                      {sk.item}
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0 max-w-[110px] truncate">{t(trainingTip(sk.score))}</span>
                    <span className="text-sm font-black tabular-nums w-8 text-right shrink-0" style={{ color: scoreColor(sk.score) }}>
                      {sk.score.toFixed(1)}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
