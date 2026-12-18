// Tab PDCA: theo dõi dự án cải tiến theo vòng Plan → Do → Check → Action, lưu lịch sử từng vòng.
// Dữ liệu: mục `projects` (xem cấu trúc ở src/lib/pdca.js). Mục `actions` cũ không dùng ở tab này.
// Quyền sửa: khóa `pdca`. Không có quyền → chỉ xem. Ghi điểm Check vào đợt chấm cần thêm quyền `assess`.
// Dự án gắn skill: lúc tạo chọn SBU → Level → các skill; xong Check thì điểm ghi vào một đợt chấm mới.
// Bố cục: trái là danh sách dự án, phải là chi tiết; trên điện thoại xem từng bước (danh sách → chi tiết).
import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Target, User, TriangleAlert, ArrowRight, Check, Search } from 'lucide-react'
import { Card, Button, Modal, Field, Input, Select, Badge, Empty, ViewOnlyNote, cx } from '../ui/ui.jsx'
import { filterBySearch } from '../lib/settings.js'
import { useData } from '../data/DataContext.jsx'
import { newId, today } from '../data/ids.js'
import { pdcaScoreSession } from '../lib/assess.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { useNotify } from '../lib/notify.js'
import { useTeam } from '../lib/team.js'
import { useT } from '../i18n/i18n.jsx'
import {
  PHASES, PHASE_COLOR, PHASE_BG, PHASE_DESC, newProject, normProject, updateProject, overdueCount, skillPlanTasks, checkSkillScores,
} from '../lib/pdca.js'
import ProjectDetail, { PhaseDots } from './pdca/ProjectDetail.jsx'

export default function Pdca() {
  const t = useT()
  const { data, save } = useData()
  const { can, who } = useAuth()
  const { notify } = useNotify()
  const team = useTeam()
  const { members } = team
  const canEdit = can('pdca')

  const projects = useMemo(() => data.projects.map(normProject), [data.projects])
  const active = projects.filter((p) => !p.completed)
  const done = projects.filter((p) => p.completed)

  const [selId, setSelId] = useState(null)
  const [showDetail, setShowDetail] = useState(false) // chỉ có tác dụng trên điện thoại
  const [draft, setDraft] = useState(null) // dự án đang tạo (Modal)
  const sel = projects.find((p) => p.id === selId) || active[0] || done[0] || null

  // Báo cho người khác 1,8 giây sau lần sửa cuối (giống mt4NotifyDebounced bản cũ).
  // Dùng ref để lúc gửi luôn lấy hàm notify mới nhất (danh sách thông báo mới nhất).
  const notifyRef = useRef(notify)
  notifyRef.current = notify
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  function commit(next) {
    save('projects', next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => notifyRef.current('pdca', 'actions', 'PDCA cập nhật', `${who} đã cập nhật mục PDCA Actions`), 1800)
  }
  const change = (id, fn) => commit(updateProject(projects, id, fn))

  // Xong Check của dự án gắn skill: ghi điểm vào một đợt chấm mới (đợt cũ giữ nguyên).
  // Trả về id đợt đã ghi, null (không có gì để ghi, vẫn chuyển giai đoạn) hoặc 'cancel' (người dùng bấm Hủy).
  async function writeCheckScores(p) {
    const changes = checkSkillScores(p)
    const n = Object.keys(changes).length
    if (!p.member || !n) return null
    if (!can('assess')) {
      window.alert(t('Bạn chưa có quyền Sửa ở Chấm điểm nên điểm Check không được ghi vào Tổng quan.'))
      return null
    }
    const label = `PDCA: ${p.title}`
    if (!window.confirm(t('Ghi điểm Check của {n} skill cho {name} vào đợt chấm mới "{label}"? Tổng quan sẽ lấy điểm này.', { n, name: p.member, label })))
      return 'cancel'
    const id = newId('sess')
    const res = pdcaScoreSession({ sessions: data.sessions, scores: data.scores, member: p.member, changes, label, date: today(), id })
    await save('sessions', res.sessions)
    await save('scores', res.scores)
    notify('assess', 'assess', 'Assess cập nhật', `${who} đã ghi điểm PDCA (${p.member})`)
    return id
  }

  const needMember = !!draft && draft.skills.length > 0 && !draft.member
  function create() {
    if (!draft || !draft.title.trim() || needMember) return
    let p = { ...draft, title: draft.title.trim() }
    if (p.skills.length) {
      p = { ...p, focus: p.focus || `${p.sbu} ${p.level}`, phases: { ...p.phases, Plan: { ...p.phases.Plan, tasks: skillPlanTasks(p.skills, team.flat) } } }
    } else p = { ...p, sbu: '', level: '' }
    commit([...projects, p])
    setSelId(draft.id)
    setShowDetail(true)
    setDraft(null)
  }
  function remove(id) {
    if (!window.confirm(t('Xóa dự án này?'))) return
    commit(projects.filter((p) => p.id !== id))
    setSelId(null)
    setShowDetail(false)
  }
  const open = (id) => {
    setSelId(id)
    setShowDetail(true)
  }
  const startNew = () => setDraft(newProject(members))

  return (
    <div className="space-y-4">
      <ViewOnlyNote show={!canEdit} />

      <div className="flex items-center gap-3 flex-wrap">
        <div>
          <h2 className="text-base font-bold text-slate-800">{t('Dự án PDCA')}</h2>
          <div className="text-xs text-slate-500">{t('{a} đang chạy · {b} hoàn thành', { a: active.length, b: done.length })}</div>
        </div>
        {canEdit && (
          <Button variant="primary" icon={Plus} className="ml-auto" onClick={startNew}>
            {t('Dự án mới')}
          </Button>
        )}
      </div>

      <PhaseLegend />

      {!projects.length ? (
        <Card>
          <Empty icon={Target}>
            <p className="font-medium text-slate-600">{t('Chưa có dự án PDCA nào')}</p>
            <p className="mt-1 mb-3">{t('Tạo dự án để theo dõi cải tiến theo vòng Plan → Do → Check → Action')}</p>
            {canEdit && (
              <Button variant="primary" icon={Plus} onClick={startNew}>
                {t('Dự án mới')}
              </Button>
            )}
          </Empty>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[340px_minmax(0,1fr)] items-start">
          <div className={cx('space-y-4', showDetail && 'hidden lg:block')}>
            <ProjectGroup title={t('Đang chạy')} list={active} selId={sel?.id} onOpen={open} />
            <ProjectGroup title={t('Hoàn thành')} list={done} selId={sel?.id} onOpen={open} />
          </div>
          <div className={cx('min-w-0', !showDetail && 'hidden lg:block')}>
            {sel && (
              <ProjectDetail
                key={sel.id}
                project={sel}
                canEdit={canEdit}
                onChange={(fn) => change(sel.id, fn)}
                team={team}
                onCheckDone={writeCheckScores}
                onDelete={() => remove(sel.id)}
                onBack={() => setShowDetail(false)}
              />
            )}
          </div>
        </div>
      )}

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={t('Dự án PDCA mới')}
        footer={
          <>
            <Button onClick={() => setDraft(null)}>{t('Hủy')}</Button>
            <Button variant="primary" icon={Check} disabled={!draft?.title.trim() || needMember} onClick={create}>
              {t('Tạo dự án')}
            </Button>
          </>
        }
      >
        {draft && (
          <div className="space-y-3">
            <Field label={t('Tên dự án *')}>
              <Input
                autoFocus
                value={draft.title}
                placeholder={t('vd: Nick Lai — Nâng kỹ năng Metal Detector Basic')}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && create()}
              />
            </Field>
            <Field label={t('Thành viên')} hint={needMember ? t('Dự án gắn skill cần chọn một người để ghi điểm.') : undefined}>
              <Select
                value={draft.member}
                onChange={(e) => setDraft({ ...draft, member: e.target.value })}
                options={[{ value: '', label: t('Cả team') }, ...members]}
              />
            </Field>
            <SkillPicker team={team} draft={draft} setDraft={setDraft} />
            <Field label={t('Trọng tâm (SBU / skill / vấn đề)')}>
              <Input
                value={draft.focus}
                placeholder={draft.skills.length ? `${draft.sbu} ${draft.level}` : t('vd: X-ray Basic Installation, Utilization thấp...')}
                onChange={(e) => setDraft({ ...draft, focus: e.target.value })}
              />
            </Field>
          </div>
        )}
      </Modal>
    </div>
  )
}

/**
 * Chọn SBU → Level → các skill thuộc Level đó (gom theo Category). Không chọn SBU = dự án không gắn skill.
 * Lọc thêm theo Category và ô Tìm skill (filterBySearch) cho danh sách dài; skill đã chọn vẫn giữ khi bị lọc ẩn.
 */
function SkillPicker({ team, draft, setDraft }) {
  const t = useT()
  const [cat, setCat] = useState('')
  const [q, setQ] = useState('')
  const levels = draft.sbu ? Object.keys(team.skills[draft.sbu] || {}) : []
  const all = team.flat.filter((s) => s.sbu === draft.sbu && s.lvl === draft.level)
  const allCats = [...new Set(all.map((s) => s.cat))]
  const items = filterBySearch(all.filter((s) => !cat || s.cat === cat), q)
  const cats = [...new Set(items.map((s) => s.cat))]
  const toggle = (key) =>
    setDraft({ ...draft, skills: draft.skills.includes(key) ? draft.skills.filter((k) => k !== key) : [...draft.skills, key] })
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Field label="SBU">
          <Select
            value={draft.sbu}
            onChange={(e) => (setDraft({ ...draft, sbu: e.target.value, level: '', skills: [] }), setCat(''))}
            options={[{ value: '', label: t('Không gắn skill') }, ...team.sbus]}
          />
        </Field>
        <Field label="Level">
          <Select
            value={draft.level}
            disabled={!draft.sbu}
            onChange={(e) => (setDraft({ ...draft, level: e.target.value, skills: [] }), setCat(''))}
            options={[{ value: '', label: '—' }, ...levels]}
          />
        </Field>
      </div>
      {draft.level && (
        <div>
          <div className="text-xs font-medium text-slate-600 mb-1">
            {t('Skill cho Plan')} · <span className="text-slate-400">{t('{n} đã chọn', { n: draft.skills.length })}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 mb-2">
            <Select value={cat} onChange={(e) => setCat(e.target.value)} options={[{ value: '', label: t('Tất cả Category') }, ...allCats]} />
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input className="pl-8" value={q} placeholder={t('Tìm skill…')} onChange={(e) => setQ(e.target.value)} />
            </div>
          </div>
          <div className="max-h-64 overflow-auto rounded-lg border border-slate-200 p-2 space-y-2">
            {cats.map((c) => (
              <div key={c}>
                <div className="text-[11px] font-semibold text-slate-400 mb-1">{c}</div>
                <div className="flex flex-wrap gap-1.5">
                  {items
                    .filter((s) => s.cat === c)
                    .map((s) => (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => toggle(s.key)}
                        className={cx(
                          'px-2 py-1 text-xs rounded-lg border text-left',
                          draft.skills.includes(s.key) ? 'bg-brand-600 text-white border-brand-600' : 'text-slate-600 border-slate-300 hover:border-brand-400',
                        )}
                      >
                        {s.item}
                      </button>
                    ))}
                </div>
              </div>
            ))}
            {!items.length && <div className="text-xs text-slate-400 italic">{all.length ? t('Không thấy skill nào có từ khóa này.') : t('Level này chưa có skill.')}</div>}
          </div>
        </div>
      )}
    </div>
  )
}

/** 4 ô giải thích từng giai đoạn */
function PhaseLegend() {
  const t = useT()
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {PHASES.map((ph, i) => (
        <div key={ph} className="rounded-xl p-2.5" style={{ background: PHASE_BG[ph], border: `1px solid ${PHASE_COLOR[ph]}44` }}>
          <div className="flex items-center gap-1 text-sm font-black" style={{ color: PHASE_COLOR[ph] }}>
            {i > 0 && <ArrowRight size={12} className="text-slate-300" />}
            {ph}
          </div>
          <div className="text-[11px] text-slate-500 leading-snug mt-0.5">{t(PHASE_DESC[ph])}</div>
        </div>
      ))}
    </div>
  )
}

function ProjectGroup({ title, list, selId, onOpen }) {
  const t = useT()
  if (!list.length) return null
  return (
    <div>
      <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 px-1">
        {title} ({list.length})
      </div>
      <div className="space-y-2">
        {list.map((p) => {
          const late = overdueCount(p)
          return (
            <button
              type="button"
              key={p.id}
              onClick={() => onOpen(p.id)}
              className={cx(
                'w-full text-left bg-white rounded-xl border p-3 shadow-sm hover:border-brand-400 transition',
                selId === p.id ? 'border-brand-500 ring-2 ring-brand-100' : 'border-slate-200',
                p.completed && 'opacity-80',
              )}
            >
              <div className="flex items-center gap-2">
                <PhaseDots project={p} />
                <span className="ml-auto text-[11px] text-slate-400">{p.createdAt}</span>
              </div>
              <div className="mt-1.5 text-sm font-semibold text-slate-800 line-clamp-2">{p.title || t('(chưa đặt tên)')}</div>
              <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                {p.completed ? (
                  <Badge color="#15803d">{t('Hoàn thành')}</Badge>
                ) : (
                  <Badge color={PHASE_COLOR[p.currentPhase]} bg={PHASE_BG[p.currentPhase]}>
                    {p.currentPhase}
                  </Badge>
                )}
                <Badge>{t('Vòng {n}', { n: p.cycleNumber })}</Badge>
                {p.cycles.length > 0 && <Badge color="#4f46e5">{t('{n} vòng cũ', { n: p.cycles.length })}</Badge>}
                {!p.completed && <span className="text-[11px] text-slate-400">{t('{n} mục', { n: p.phases[p.currentPhase].tasks.length })}</span>}
                {late > 0 && (
                  <Badge color="#dc2626" bg="#fee2e2">
                    <TriangleAlert size={11} className="mr-0.5" />
                    {t('{n} quá hạn', { n: late })}
                  </Badge>
                )}
              </div>
              <div className="mt-1 text-xs text-slate-500 flex items-center gap-1 min-w-0">
                <User size={12} className="shrink-0" />
                <span className="truncate">
                  {p.member || t('Cả team')}
                  {p.focus ? ' · ' + p.focus : ''}
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
