// Chi tiết một Pending Job: thông tin, danh sách action (thêm / sửa / done / xóa), lịch sử sửa (admin).
import { useState } from 'react'
import { ArrowLeft, Pencil, Trash2, Plus, X, Check, AlertTriangle } from 'lucide-react'
import { Button, IconButton, Input, TextArea, EditHistory, Badge, cx } from '../../ui/ui.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { actLead, fmtDate, isDone, isIncomplete, todayIso } from '../../lib/pendingJobs.js'

function Info({ label, value, wide }) {
  return (
    <div className={cx('min-w-0', wide && 'col-span-2')}>
      <div className="text-[11px] text-slate-400">{label}</div>
      <div className="text-sm text-slate-800 break-words whitespace-pre-wrap">{value || <span className="text-slate-300">—</span>}</div>
    </div>
  )
}

/** Màu khung action: quá hạn đỏ, xong xanh lá, có hạn vàng, còn lại xanh nhạt (giống bản cũ) */
function boxClass(li, a) {
  if (li.overdue) return 'bg-red-50 border-red-400'
  if (a.done) return 'bg-emerald-50 border-emerald-200'
  if (li.has) return 'bg-amber-50 border-amber-300'
  return 'bg-sky-50 border-sky-200'
}

function ActionItem({ a, canEdit, isAdmin, onToggle, onEdit, onDelete }) {
  const t = useT()
  const li = actLead(a)
  const [ed, setEd] = useState(null) // { content, date, leadTime } khi đang sửa
  if (ed)
    return (
      <div className="border rounded-lg p-2 bg-white border-brand-600/40 space-y-2">
        <TextArea rows={3} value={ed.content} onChange={(e) => setEd({ ...ed, content: e.target.value })} autoFocus />
        <div className="flex flex-wrap gap-2 items-end">
          <label className="text-[11px] text-slate-500">{t('Ngày')}<Input type="date" className="h-8 w-36" value={ed.date} onChange={(e) => setEd({ ...ed, date: e.target.value })} /></label>
          <label className="text-[11px] text-slate-500">Lead-time<Input type="date" className="h-8 w-36" value={ed.leadTime} onChange={(e) => setEd({ ...ed, leadTime: e.target.value })} /></label>
          <Button size="sm" variant="primary" icon={Check} onClick={() => { onEdit(ed); setEd(null) }}>{t('Lưu')}</Button>
          <Button size="sm" variant="ghost" onClick={() => setEd(null)}>{t('Hủy')}</Button>
        </div>
      </div>
    )
  return (
    <div className={cx('border rounded-lg p-2', boxClass(li, a))}>
      <div className="flex items-start gap-2">
        <div className={cx('text-xs font-semibold flex-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5', li.overdue ? 'text-red-800' : 'text-slate-700')}>
          <span>{fmtDate(a.date)}</span>
          <span className="text-slate-400">·</span>
          <span>{a.person}</span>
          {li.has && <span className="text-slate-500 font-normal">· LT {fmtDate(a.leadTime)}</span>}
          {li.label && (
            <Badge color={li.overdue ? '#b91c1c' : li.done ? '#047857' : li.delta === 0 ? '#c2410c' : '#92400e'}>
              {li.overdue && <AlertTriangle size={11} className="mr-0.5" />}
              {t(li.label.replace(/\d+/, '{n}'), { n: Math.abs(li.delta) })}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {canEdit && li.has && (
            <label className={cx('flex items-center gap-1 text-xs font-semibold mr-1 cursor-pointer', a.done ? 'text-emerald-700' : li.overdue ? 'text-red-700' : 'text-slate-600')}>
              <input type="checkbox" checked={!!a.done} onChange={onToggle} /> Done
            </label>
          )}
          {canEdit && <IconButton icon={Pencil} title={t('Sửa')} onClick={() => setEd({ content: a.content || '', date: a.date || todayIso(), leadTime: a.leadTime || '' })} />}
          {isAdmin && <IconButton icon={X} title={t('Xóa (admin)')} className="hover:text-red-600" onClick={onDelete} />}
        </div>
      </div>
      <div className={cx('text-sm whitespace-pre-wrap mt-1', li.overdue ? 'text-red-900 font-medium' : 'text-slate-700')}>{a.content}</div>
    </div>
  )
}

function AddAction({ who, onAdd }) {
  const t = useT()
  const [date, setDate] = useState(todayIso())
  const [lead, setLead] = useState('')
  const [txt, setTxt] = useState('')
  const [err, setErr] = useState('')
  const add = () => {
    if (!txt.trim()) return setErr(t('Nhập nội dung action'))
    onAdd({ date, leadTime: lead, content: txt.trim() })
    setTxt('')
    setLead('')
    setErr('')
  }
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-lg p-2 space-y-2">
      <div className="flex flex-wrap gap-2 text-[11px] text-slate-500">
        <label>{t('Ngày')}<Input type="date" className="h-8 w-36" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label title={t('Hạn monitor (để trống nếu không cần)')}>Lead-time<Input type="date" className="h-8 w-36" value={lead} onChange={(e) => setLead(e.target.value)} /></label>
        <div>{t('Người input')}<div className="h-8 px-2 flex items-center rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-800">{who}</div></div>
      </div>
      <TextArea
        rows={3}
        value={txt}
        onChange={(e) => setTxt(e.target.value)}
        placeholder={t('Xuống dòng được · Ctrl+Enter để thêm')}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || e.nativeEvent.isComposing) return
          e.preventDefault()
          add()
        }}
      />
      <div className="flex items-center gap-2">
        <Button size="sm" variant="primary" icon={Plus} onClick={add}>{t('Thêm action')}</Button>
        {err && <span className="text-xs text-amber-700">{err}</span>}
      </div>
    </div>
  )
}

export default function JobDetail({ job, who, canEdit, isAdmin, onBack, onEditInfo, onDelete, actions }) {
  const t = useT()
  const done = isDone(job)
  return (
    <div className="space-y-3">
      <button type="button" className="lg:hidden inline-flex items-center gap-1 text-sm font-semibold text-brand-700" onClick={onBack}>
        <ArrowLeft size={15} /> {t('Danh sách job')}
      </button>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="font-bold text-slate-800 text-base">WO {job.woNumber || t('(chưa có số)')}</div>
          <div className="text-sm text-slate-500 truncate">{job.shipTo}</div>
          <div className="mt-1 flex flex-wrap gap-1">
            {job.woStatus && <Badge color={done ? '#047857' : isIncomplete(job) ? '#b45309' : '#475569'}>{job.woStatus}</Badge>}
            {job.woType && <Badge>{job.woType}</Badge>}
          </div>
        </div>
        {canEdit && (
          <div className="flex gap-1 shrink-0">
            <Button size="sm" icon={Pencil} onClick={onEditInfo}>{t('Sửa')}</Button>
            <Button size="sm" variant="danger" icon={Trash2} onClick={onDelete}>{t('Xóa job')}</Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-2 border border-slate-100 rounded-lg p-3">
        <Info label="STT" value={job.stt} />
        <Info label="Territory" value={job.territory} />
        <Info label="City" value={job.city} />
        <Info label="Model" value={job.model} />
        <Info label="FT host" value={job.ftHost} />
        <Info label="FT Support" value={job.ftSupport} />
        <Info label="Start date" value={fmtDate(job.startDate)} />
        <Info label="Serial number" value={(job.serials || []).join(', ')} />
        <Info label="Job Description" value={job.jobDescription} wide />
      </div>

      <div>
        <div className="text-sm font-semibold text-slate-700 mb-1.5">Actions ({(job.actions || []).length})</div>
        {canEdit && !done && <AddAction who={who} onAdd={actions.add} />}
        {done && <div className="text-xs text-slate-400">{t('Job Completed — chỉ xem lại')}</div>}
        <div className="space-y-2 mt-2">
          {(job.actions || []).map((a) => (
            <ActionItem
              key={a.id}
              a={a}
              canEdit={canEdit}
              isAdmin={isAdmin}
              onToggle={() => actions.toggle(a.id)}
              onEdit={(ed) => actions.edit(a.id, ed)}
              onDelete={() => actions.remove(a.id)}
            />
          ))}
        </div>
      </div>

      {isAdmin && (
        <div className="border-t border-slate-100 pt-2">
          <EditHistory items={job.edits} />
          {!!(job.history || []).length && (
            <details className="mt-2 text-[11px]">
              <summary className="text-slate-500 cursor-pointer underline">{t('Action đã xóa')} ({job.history.length})</summary>
              <div className="mt-1 space-y-1">
                {job.history.map((a, i) => (
                  <div key={a.id || i} className="border border-slate-200 rounded p-2 bg-stone-50">
                    <div className="text-slate-500">{String(a.deletedAt || '').replace('T', ' ').slice(0, 16)} · {a.deletedBy}</div>
                    <div className="font-semibold">{a.date} · {a.person}</div>
                    <div className="line-through text-slate-600 whitespace-pre-wrap">{a.content}</div>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  )
}
