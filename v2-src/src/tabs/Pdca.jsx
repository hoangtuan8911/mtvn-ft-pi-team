// Tab PDCA: theo dõi dự án cải tiến theo vòng Plan → Do → Check → Action, lưu lịch sử từng vòng.
// Dữ liệu: mục `projects` (xem cấu trúc ở src/lib/pdca.js). Mục `actions` cũ không dùng ở tab này.
// Quyền sửa: khóa `pdca`. Không có quyền → chỉ xem.
// Bố cục: trái là danh sách dự án, phải là chi tiết; trên điện thoại xem từng bước (danh sách → chi tiết).
import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Target, User, TriangleAlert, ArrowRight, Check } from 'lucide-react'
import { Card, Button, Modal, Field, Input, Select, Badge, Empty, ViewOnlyNote, cx } from '../ui/ui.jsx'
import { useData } from '../data/DataContext.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { useNotify } from '../lib/notify.js'
import { useTeam } from '../lib/team.js'
import { useT } from '../i18n/i18n.jsx'
import { PHASES, PHASE_COLOR, PHASE_BG, PHASE_DESC, newProject, normProject, updateProject, overdueCount } from '../lib/pdca.js'
import ProjectDetail, { PhaseDots } from './pdca/ProjectDetail.jsx'

export default function Pdca() {
  const t = useT()
  const { data, save } = useData()
  const { can, who } = useAuth()
  const { notify } = useNotify()
  const { members } = useTeam()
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

  function create() {
    if (!draft || !draft.title.trim()) return
    commit([...projects, { ...draft, title: draft.title.trim() }])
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
            <Button variant="primary" icon={Check} disabled={!draft?.title.trim()} onClick={create}>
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
                placeholder={t('vd: Gary Do — Nâng kỹ năng Metal Detector Basic')}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && create()}
              />
            </Field>
            <Field label={t('Thành viên')}>
              <Select
                value={draft.member}
                onChange={(e) => setDraft({ ...draft, member: e.target.value })}
                options={[{ value: '', label: t('Cả team') }, ...members]}
              />
            </Field>
            <Field label={t('Trọng tâm (SBU / skill / vấn đề)')}>
              <Input
                value={draft.focus}
                placeholder={t('vd: X-ray Basic Installation, Utilization thấp...')}
                onChange={(e) => setDraft({ ...draft, focus: e.target.value })}
              />
            </Field>
          </div>
        )}
      </Modal>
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
