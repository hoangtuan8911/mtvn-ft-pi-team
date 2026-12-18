// Chi tiết một dự án PDCA: báo cáo các vòng, vòng cũ (xem lại), vòng hiện tại theo 4 giai đoạn, nút chuyển giai đoạn.
// Mọi thay đổi gọi onChange(fn) với fn: dự án → dự án mới (hàm trong src/lib/pdca.js).
import { useEffect, useState } from 'react'
import {
  ChevronLeft, ChevronDown, ChevronRight, ChartColumn, Trash2, Check, Plus, X, User, ArrowRight, CircleCheck,
  RefreshCw, StickyNote, TriangleAlert, History,
} from 'lucide-react'
import { Card, Button, IconButton, Input, TextArea, Badge, cx } from '../../ui/ui.jsx'
import { scoreColor, scoreBg, fmt1 } from '../../lib/scores.js'
import { useT } from '../../i18n/i18n.jsx'
import {
  PHASES, PHASE_COLOR, PHASE_BG, PHASE_DESC, PHASE_HINT, addTask, delTask, updTask, setNote, advance, advanceWarning,
  completeCycle, completeWarning, startNewCycle, cycleStats, allCycleSnaps, isOverdue, normProject,
} from '../../lib/pdca.js'

/** Chấm tròn P-D-C-A thể hiện giai đoạn của dự án */
export function PhaseDots({ project }) {
  const idx = PHASES.indexOf(project.currentPhase)
  return (
    <div className="flex items-center gap-0.5 shrink-0">
      {PHASES.map((ph, i) => {
        const done = project.completed || i < idx
        const cur = !project.completed && i === idx
        return (
          <div key={ph} className="flex items-center gap-0.5">
            {i > 0 && <div className="w-2 h-px bg-slate-200" />}
            <div
              className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold"
              style={{
                background: done ? PHASE_COLOR[ph] : cur ? PHASE_BG[ph] : '#f1f5f9',
                color: done ? '#fff' : cur ? PHASE_COLOR[ph] : '#94a3b8',
                border: `2px solid ${cur ? PHASE_COLOR[ph] : 'transparent'}`,
              }}
            >
              {done ? <Check size={11} strokeWidth={3} /> : ph[0]}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function ProjectDetail({ project: p, canEdit, onChange, onDelete, onBack, team, onCheckDone }) {
  const t = useT()
  const [report, setReport] = useState(false)
  const idx = PHASES.indexOf(p.currentPhase)

  async function doAdvance() {
    const w = advanceWarning(p)
    if (w && !window.confirm(t(w.key, { n: w.n }))) return
    // Xong Check của dự án gắn skill: ghi điểm vào đợt chấm mới trước, nhớ id đợt ở Check
    const sid = p.currentPhase === 'Check' && onCheckDone ? await onCheckDone(p) : null
    if (sid === 'cancel') return
    onChange((x) => {
      const a = advance(x)
      return sid ? { ...a, phases: { ...a.phases, Check: { ...a.phases.Check, scoreSessionId: sid } } } : a
    })
  }
  function doComplete() {
    const w = completeWarning(p)
    if (w && !window.confirm(t(w.key))) return
    onChange((x) => completeCycle(x))
  }

  return (
    <div className="space-y-3">
      <Button variant="ghost" size="sm" icon={ChevronLeft} className="lg:hidden" onClick={onBack}>
        {t('Danh sách dự án')}
      </Button>

      {/* Đầu trang dự án */}
      <Card>
        <div className="flex items-start gap-3 flex-wrap">
          <div className="min-w-0 flex-1">
            <PhaseDots project={p} />
            <h3 className="mt-2 text-lg font-bold text-slate-800 break-words">{p.title || t('(chưa đặt tên)')}</h3>
            <div className="mt-1 flex items-center gap-1.5 flex-wrap text-xs text-slate-500">
              {p.completed ? (
                <Badge color="#15803d">{t('Hoàn thành')}</Badge>
              ) : (
                <Badge color={PHASE_COLOR[p.currentPhase]} bg={PHASE_BG[p.currentPhase]}>
                  {p.currentPhase}
                </Badge>
              )}
              <Badge>{t('Vòng {n}', { n: p.cycleNumber })}</Badge>
              <span className="inline-flex items-center gap-1">
                <User size={12} />
                {p.member || t('Cả team')}
              </span>
              {p.skills.length > 0 && (
                <Badge color="#2563eb">
                  {p.sbu} · {p.level} · {t('{n} skill', { n: p.skills.length })}
                </Badge>
              )}
              {p.focus && <span>· {p.focus}</span>}
              <span className="text-slate-400">· {p.createdAt}</span>
            </div>
          </div>
          <div className="flex gap-1.5">
            <Button size="sm" icon={ChartColumn} variant={report ? 'primary' : 'secondary'} onClick={() => setReport(!report)}>
              {t('Báo cáo')}
            </Button>
            {canEdit && (
              <Button size="sm" variant="danger" icon={Trash2} onClick={onDelete}>
                {t('Xóa')}
              </Button>
            )}
          </div>
        </div>
        {report && <ReportTable project={p} />}
      </Card>

      {/* Các vòng đã lưu */}
      {p.cycles.length > 0 && (
        <Card title={t('Các vòng đã lưu (xem lại)')} icon={History} bodyClass="p-3 space-y-2">
          {p.cycles.map((snap, i) => (
            <OldCycle key={i} snap={snap} />
          ))}
        </Card>
      )}

      {/* Vòng hiện tại */}
      <Card
        title={t('Vòng hiện tại #{n}', { n: p.cycleNumber }) + ' — ' + (p.completed ? t('đã hoàn thành') : t('đang chạy'))}
        bodyClass="p-0"
      >
        {PHASES.map((ph, i) => {
          const done = p.completed || i < idx
          const cur = !p.completed && i === idx
          return (
            <div key={ph} className={cx('border-b border-slate-100 last:border-b-0', !done && !cur && 'opacity-40')}>
              <PhaseHeader phase={ph} num={i + 1} done={done} cur={cur} completedAt={p.phases[ph].completedAt} />
              {(cur || done) && <PhaseBody project={p} phase={ph} editable={canEdit && cur} onChange={onChange} team={team} />}
            </div>
          )
        })}

        {!p.completed && canEdit && (
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center gap-3 flex-wrap rounded-b-xl">
            {p.currentPhase === 'Action' ? (
              <Button variant="success" icon={CircleCheck} onClick={doComplete}>
                {t('Hoàn thành vòng')}
              </Button>
            ) : (
              <button
                type="button"
                onClick={doAdvance}
                className="h-9 px-3 rounded-lg text-sm font-semibold text-white inline-flex items-center gap-1.5"
                style={{ background: PHASE_COLOR[PHASES[idx + 1]] }}
              >
                {t('Chuyển sang {ph}', { ph: PHASES[idx + 1] })}
                <ArrowRight size={15} />
              </button>
            )}
            <span className="text-xs text-slate-500">{t(PHASE_HINT[p.currentPhase])}</span>
          </div>
        )}
        {p.completed && (
          <div className="px-4 py-3 bg-emerald-50 border-t border-emerald-100 flex items-center gap-3 flex-wrap rounded-b-xl">
            <div className="flex-1 text-sm font-semibold text-emerald-700">
              {canEdit
                ? t('Vòng {n} đã hoàn thành. Bấm "Bắt đầu vòng mới" để lưu vòng này vào lịch sử.', { n: p.cycleNumber })
                : t('Vòng {n} đã hoàn thành.', { n: p.cycleNumber })}
            </div>
            {canEdit && (
              <Button variant="primary" icon={RefreshCw} onClick={() => onChange((x) => startNewCycle(x))}>
                {t('Bắt đầu vòng mới')}
              </Button>
            )}
          </div>
        )}
      </Card>
    </div>
  )
}

function PhaseHeader({ phase, num, done, cur, completedAt }) {
  const t = useT()
  const c = PHASE_COLOR[phase]
  return (
    <div className="px-4 py-2.5 flex items-center gap-3" style={{ background: cur ? PHASE_BG[phase] : done ? '#f8fafc' : '#fff' }}>
      <div
        className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0"
        style={{ background: done ? c : cur ? c + '22' : '#e2e8f0', color: done ? '#fff' : cur ? c : '#94a3b8' }}
      >
        {done ? <Check size={14} strokeWidth={3} /> : num}
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-bold" style={{ color: cur ? c : done ? '#334155' : '#94a3b8' }}>
            {phase}
          </span>
          {done && completedAt && <span className="text-xs text-slate-400">{t('xong {d}', { d: completedAt })}</span>}
          {cur && (
            <Badge color={c} bg={c + '22'}>
              {t('Đang làm')}
            </Badge>
          )}
        </div>
        <div className="text-xs text-slate-400">{t(PHASE_DESC[phase])}</div>
      </div>
    </div>
  )
}

/** Ô nhập chỉ lưu khi rời ô (tránh ghi cả mục lên cloud sau mỗi phím gõ). */
function DraftInput({ value, onCommit, multiline, ...p }) {
  const [v, setV] = useState(value || '')
  const [focused, setFocused] = useState(false)
  useEffect(() => {
    if (!focused) setV(value || '')
  }, [value, focused])
  const Comp = multiline ? TextArea : Input
  return (
    <Comp
      value={v}
      onChange={(e) => setV(e.target.value)}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false)
        if (v !== (value || '')) onCommit(v)
      }}
      {...p}
    />
  )
}

/** Nội dung một giai đoạn. editable = đang ở giai đoạn này và có quyền sửa. */
function PhaseBody({ project: p, phase, editable, onChange, team }) {
  const t = useT()
  const ph = p.phases[phase]
  const items = ph.tasks
  const upd = (id, field, value) => onChange((x) => updTask(x, phase, id, field, value))
  const withSkills = p.skills.length > 0 && team
  // Điểm hiện tại của người này (đợt chấm mới nhất) để so khi chấm Check
  const latest = team && team.latest
  const curScore = (key) => {
    const v = latest && p.member && team.scores[latest.id]?.[p.member]?.[key]
    return v == null || v === '' ? null : v
  }
  const savedSess = team && ph.scoreSessionId && team.sessions.find((s) => s.id === ph.scoreSessionId)

  let body
  if (phase === 'Plan' && withSkills)
    body = (
      <SkillPlanList
        items={items}
        editable={editable}
        options={team.flat.filter((s) => s.sbu === p.sbu && s.lvl === p.level && !items.some((it) => it.skillKey === s.key))}
        onAdd={(s) => onChange((x) => ({ ...addTask(x, 'Plan', s.item, { skillKey: s.key }), skills: [...x.skills.filter((k) => k !== s.key), s.key] }))}
        onDel={(it) => onChange((x) => ({ ...delTask(x, 'Plan', it.id), skills: x.skills.filter((k) => k !== it.skillKey) }))}
      />
    )
  else if (phase === 'Plan' || phase === 'Action')
    body = (
      <SimpleList
        items={items}
        editable={editable}
        placeholder={phase === 'Plan' ? t('Thêm kế hoạch sẽ thực hiện…') : t('Thêm action tiếp theo cho vòng PDCA sau…')}
        onAdd={(text) => onChange((x) => addTask(x, phase, text))}
        onDel={(id) => onChange((x) => delTask(x, phase, id))}
      />
    )
  else if (phase === 'Do')
    body = (
      <div className="space-y-2">
        <div className="hidden md:grid grid-cols-[1.2fr_1.4fr_0.8fr_0.8fr_0.7fr] gap-2 text-xs font-semibold text-slate-400 px-2">
          <span>{t('Kế hoạch')}</span>
          <span>{t('Nội dung thực hiện')}</span>
          <span>{t('Bắt đầu')}</span>
          <span>{t('Kết thúc')}</span>
          <span>Lead-time</span>
        </div>
        {items.map((it) => {
          const late = isOverdue(p, it)
          return (
            <div
              key={it.id}
              className={cx(
                'grid grid-cols-2 md:grid-cols-[1.2fr_1.4fr_0.8fr_0.8fr_0.7fr] gap-2 items-start rounded-lg p-2 border',
                late ? 'bg-red-50 border-red-200' : 'bg-amber-50/40 border-amber-100',
              )}
            >
              <div className="col-span-2 md:col-span-1 text-sm font-medium text-slate-800">
                {it.text}
                {late && (
                  <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-red-600">
                    <TriangleAlert size={11} />
                    {t('Quá hạn')}
                  </div>
                )}
              </div>
              <Cell label={t('Nội dung thực hiện')} className="col-span-2 md:col-span-1">
                {editable ? (
                  <DraftInput multiline rows={2} className="text-xs min-h-[52px]" placeholder={t('Nội dung…')} value={it.content} onCommit={(v) => upd(it.id, 'content', v)} />
                ) : (
                  <span className="text-xs text-slate-600 whitespace-pre-wrap">{it.content || '—'}</span>
                )}
              </Cell>
              <Cell label={t('Bắt đầu')}>
                {editable ? (
                  <Input type="date" className="text-xs h-8 px-2" value={it.startDate || ''} onChange={(e) => upd(it.id, 'startDate', e.target.value)} />
                ) : (
                  <span className="text-xs text-slate-500">{it.startDate || '—'}</span>
                )}
              </Cell>
              <Cell label={t('Kết thúc')}>
                {editable ? (
                  <Input
                    type="date"
                    className={cx('text-xs h-8 px-2', late && 'border-red-400 text-red-700')}
                    value={it.endDate || ''}
                    onChange={(e) => upd(it.id, 'endDate', e.target.value)}
                  />
                ) : (
                  <span className={cx('text-xs', late ? 'text-red-600 font-semibold' : 'text-slate-500')}>{it.endDate || '—'}</span>
                )}
              </Cell>
              <Cell label="Lead-time">
                {editable ? (
                  <DraftInput className="text-xs h-8 px-2" placeholder={t('vd: 3 ngày')} value={it.leadTime} onCommit={(v) => upd(it.id, 'leadTime', v)} />
                ) : (
                  <span className="text-xs text-slate-500">{it.leadTime || '—'}</span>
                )}
              </Cell>
            </div>
          )
        })}
        {!items.length && <div className="text-xs text-slate-400 italic">{t('Chưa có kế hoạch từ Plan — quay lại Plan để thêm.')}</div>}
      </div>
    )
  else
    body = (
      <div className="space-y-2">
        {items.map((it) => (
          <div key={it.id} className="rounded-lg border border-violet-100 bg-violet-50/30 p-2 space-y-1.5">
            <div className="text-sm font-medium text-slate-800">{it.text}</div>
            <div className="flex flex-wrap items-center gap-2">
              {it.skillKey && p.member && (
                <span className="text-xs text-slate-500">
                  {t('Hiện tại')}: <b style={{ color: scoreColor(curScore(it.skillKey)) }}>{curScore(it.skillKey) ?? '—'}</b>
                </span>
              )}
              <span className="text-xs text-slate-400">{t('Điểm')}</span>
              {editable ? (
                <select
                  value={it.score == null ? '' : String(it.score)}
                  onChange={(e) => upd(it.id, 'score', e.target.value === '' ? null : Number(e.target.value))}
                  className="h-8 border border-slate-300 rounded-lg px-2 text-xs font-bold bg-white"
                  style={{ color: scoreColor(it.score) }}
                >
                  <option value="">—</option>
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-xs font-bold px-1.5 rounded" style={{ color: scoreColor(it.score), background: scoreBg(it.score) }}>
                  {it.score == null ? '—' : it.score}
                </span>
              )}
              {editable ? (
                <div className="flex gap-1">
                  <ResultButton on={it.result === 'pass'} pass onClick={() => upd(it.id, 'result', 'pass')} />
                  <ResultButton on={it.result === 'fail'} onClick={() => upd(it.id, 'result', 'fail')} />
                </div>
              ) : (
                <ResultBadge result={it.result} />
              )}
            </div>
            {editable ? (
              <DraftInput className="text-xs h-8 px-2" placeholder={t('Ghi chú kết quả…')} value={it.note} onCommit={(v) => upd(it.id, 'note', v)} />
            ) : (
              it.note && <div className="text-xs text-slate-500 italic">{it.note}</div>
            )}
          </div>
        ))}
        {!items.length && <div className="text-xs text-slate-400 italic">{t('Chưa có mục từ Do.')}</div>}
        {withSkills && !ph.scoreSessionId && editable && (
          <div className="text-xs text-violet-700">{t('Khi chuyển sang Action, điểm các skill sẽ ghi vào một đợt chấm mới và cập nhật Tổng quan.')}</div>
        )}
        {ph.scoreSessionId && (
          <div className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1">
            <CircleCheck size={13} /> {t('Đã ghi điểm vào đợt chấm')}: {savedSess ? `${savedSess.date} · ${savedSess.label}` : ph.scoreSessionId}
          </div>
        )}
      </div>
    )

  return (
    <div className="px-4 sm:px-5 py-3 space-y-2">
      {body}
      {editable ? (
        <DraftInput
          multiline
          rows={2}
          className="text-xs min-h-[52px]"
          placeholder={t('Ghi chú giai đoạn {ph} (không bắt buộc)…', { ph: phase })}
          value={ph.note}
          onCommit={(v) => onChange((x) => setNote(x, phase, v))}
        />
      ) : (
        ph.note && (
          <div className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 flex gap-1.5">
            <StickyNote size={13} className="shrink-0 mt-0.5 text-slate-400" />
            <span className="whitespace-pre-wrap">{ph.note}</span>
          </div>
        )
      )}
    </div>
  )
}

/** Ô có nhãn riêng trên điện thoại (trên máy tính nhãn nằm ở dòng tiêu đề) */
function Cell({ label, className, children }) {
  return (
    <div className={cx('min-w-0', className)}>
      <div className="md:hidden text-[11px] text-slate-400 mb-0.5">{label}</div>
      {children}
    </div>
  )
}

/** Plan của dự án gắn skill: mỗi dòng là một skill; thêm bằng cách chọn skill cùng SBU / Level. */
function SkillPlanList({ items, editable, options, onAdd, onDel }) {
  const t = useT()
  const [key, setKey] = useState('')
  const pick = options.find((s) => s.key === key)
  return (
    <div className="space-y-1.5">
      {items.map((it, i) => (
        <div key={it.id} className="flex items-center gap-2 group">
          <span className="text-xs font-bold text-slate-400 w-5 shrink-0">{i + 1}</span>
          <span className="flex-1 text-sm text-slate-700 break-words">
            {it.text}
            {it.skillKey && <span className="ml-1.5 text-[11px] text-slate-400">{it.skillKey.split('||')[2]}</span>}
          </span>
          {editable && (
            <IconButton icon={X} title={t('Xóa')} className="sm:opacity-0 sm:group-hover:opacity-100 hover:text-red-600" onClick={() => onDel(it)} />
          )}
        </div>
      ))}
      {!items.length && <div className="text-xs text-slate-400 italic">{t('Chưa có skill nào.')}</div>}
      {editable && options.length > 0 && (
        <div className="flex gap-2 pt-1">
          <select className="flex-1 min-w-0 h-9 px-2 rounded-lg border border-slate-300 bg-white text-sm" value={key} onChange={(e) => setKey(e.target.value)}>
            <option value="">{t('Thêm skill cùng Level…')}</option>
            {options.map((s) => (
              <option key={s.key} value={s.key}>
                {s.cat} · {s.item}
              </option>
            ))}
          </select>
          <Button
            icon={Plus}
            disabled={!pick}
            onClick={() => {
              onAdd(pick)
              setKey('')
            }}
          >
            {t('Thêm')}
          </Button>
        </div>
      )}
    </div>
  )
}

/** Danh sách đánh số + ô thêm (Plan / Action) */
function SimpleList({ items, editable, placeholder, onAdd, onDel }) {
  const t = useT()
  const [text, setText] = useState('')
  const add = () => {
    if (!text.trim()) return
    onAdd(text.trim())
    setText('')
  }
  return (
    <div className="space-y-1.5">
      {items.map((it, i) => (
        <div key={it.id} className="flex items-center gap-2 group">
          <span className="text-xs font-bold text-slate-400 w-5 shrink-0">{i + 1}</span>
          <span className="flex-1 text-sm text-slate-700 break-words">{it.text}</span>
          {editable && (
            <IconButton icon={X} title={t('Xóa')} className="sm:opacity-0 sm:group-hover:opacity-100 hover:text-red-600" onClick={() => onDel(it.id)} />
          )}
        </div>
      ))}
      {!items.length && !editable && <div className="text-xs text-slate-400 italic">{t('Chưa có mục nào.')}</div>}
      {editable && (
        <div className="flex gap-2 pt-1">
          <Input value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
          <Button icon={Plus} onClick={add} disabled={!text.trim()}>
            {t('Thêm')}
          </Button>
        </div>
      )}
    </div>
  )
}

function ResultButton({ on, pass, onClick }) {
  const t = useT()
  const cls = pass
    ? on ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-emerald-700 border-emerald-200'
    : on ? 'bg-red-500 text-white border-red-500' : 'bg-white text-red-600 border-red-200'
  return (
    <button type="button" onClick={onClick} className={cx('h-8 px-2.5 text-xs rounded-lg font-semibold border', cls)}>
      {pass ? t('Đạt') : t('Chưa đạt')}
    </button>
  )
}

function ResultBadge({ result }) {
  const t = useT()
  if (result === 'pass') return <Badge color="#15803d" bg="#dcfce7">{t('Đạt')}</Badge>
  if (result === 'fail') return <Badge color="#dc2626" bg="#fee2e2">{t('Chưa đạt')}</Badge>
  return <Badge color="#94a3b8">—</Badge>
}

/** Bảng tổng hợp các vòng của dự án */
function ReportTable({ project: p }) {
  const t = useT()
  return (
    <div className="mt-3 overflow-x-auto rounded-lg border border-indigo-100">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-indigo-50 text-indigo-700 text-left whitespace-nowrap">
            <th className="px-3 py-1.5">{t('Vòng')}</th>
            <th className="px-2 py-1.5">Plan</th>
            <th className="px-2 py-1.5">Do</th>
            <th className="px-2 py-1.5">Check</th>
            <th className="px-2 py-1.5">{t('Đạt/Chưa')}</th>
            <th className="px-2 py-1.5">{t('Điểm TB')}</th>
            <th className="px-2 py-1.5">Action</th>
            <th className="px-2 py-1.5">{t('Trạng thái')}</th>
          </tr>
        </thead>
        <tbody>
          {allCycleSnaps(p).map((snap, i) => {
            const st = cycleStats(snap.phases)
            return (
              <tr key={i} className="border-t border-indigo-50 whitespace-nowrap">
                <td className="px-3 py-1.5 font-bold text-slate-800">#{snap.cycleNumber}</td>
                <td className="px-2 py-1.5">{st.plan}</td>
                <td className="px-2 py-1.5">{st.doo}</td>
                <td className="px-2 py-1.5">{st.chk}</td>
                <td className="px-2 py-1.5">
                  <span className="text-emerald-700 font-semibold">{st.pass}</span>/<span className={cx(st.fail > 0 && 'text-red-600 font-semibold')}>{st.fail}</span>
                </td>
                <td className="px-2 py-1.5 font-bold" style={{ color: scoreColor(st.avg) }}>
                  {fmt1(st.avg)}
                </td>
                <td className="px-2 py-1.5">{st.act}</td>
                <td className="px-2 py-1.5">
                  {snap.isCurrent ? (p.completed ? t('Hoàn thành (hiện tại)') : t('Đang chạy')) : t('Đã lưu')}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Một vòng đã lưu: bấm để mở xem lại (chỉ đọc) */
function OldCycle({ snap }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const st = cycleStats(snap.phases)
  // Dựng dự án giả "đã hoàn thành" để dùng lại PhaseBody ở chế độ chỉ đọc
  const fake = normProject({ phases: snap.phases, currentPhase: 'Action', completed: true })
  return (
    <div className="rounded-lg border border-slate-200 overflow-hidden">
      <button type="button" className="w-full flex items-center gap-2 px-3 py-2 hover:bg-slate-50 text-left flex-wrap" onClick={() => setOpen(!open)}>
        {open ? <ChevronDown size={14} className="text-slate-400" /> : <ChevronRight size={14} className="text-slate-400" />}
        <span className="text-sm font-bold text-slate-800">{t('Vòng {n}', { n: snap.cycleNumber })}</span>
        <span className="text-xs text-slate-400">{snap.completedAt || snap.createdAt || ''}</span>
        <span className="text-xs text-slate-500">
          {t('{a} plan · {b} đạt · {c} chưa', { a: st.plan, b: st.pass, c: st.fail })}
        </span>
        {st.avg != null && (
          <span className="text-xs font-bold" style={{ color: scoreColor(st.avg) }}>
            {t('TB')} {fmt1(st.avg)}
          </span>
        )}
      </button>
      {open && (
        <div className="border-t border-slate-100">
          {PHASES.map((ph) => (
            <div key={ph} className="border-t border-slate-50 first:border-t-0">
              <div className="px-4 py-1.5 flex items-center gap-2 bg-slate-50">
                <span className="text-xs font-bold" style={{ color: PHASE_COLOR[ph] }}>
                  {ph}
                </span>
                {snap.phases?.[ph]?.completedAt && <span className="text-xs text-slate-400">{t('xong {d}', { d: snap.phases[ph].completedAt })}</span>}
              </div>
              <PhaseBody project={fake} phase={ph} editable={false} onChange={() => {}} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
