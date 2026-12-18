// Một activity trong case: dòng tóm tắt (bấm để mở chi tiết), màu theo hạn (lead-time) và loại activity.
import { ChevronDown, ChevronRight, Pencil, Trash2 } from 'lucide-react'
import { IconButton, cx } from '../../ui/ui.jsx'
import { fmtDay, leadInfo, actImages } from '../../lib/issues.js'
import { useT } from '../../i18n/i18n.jsx'

// Màu theo loại (khi không có hạn hoặc đã xong)
const TYPE_TONE = [
  ['remote', 'bg-sky-50 border-sky-300 border-l-sky-600 text-sky-900'],
  ['onsite', 'bg-teal-50 border-teal-300 border-l-teal-600 text-teal-900'],
  ['depot', 'bg-indigo-50 border-indigo-300 border-l-indigo-600 text-indigo-900'],
  ['email', 'bg-cyan-50 border-cyan-300 border-l-cyan-600 text-cyan-900'],
  ['follow', 'bg-slate-50 border-sky-200 border-l-sky-500 text-sky-900'],
]
const OTHER_TONE = 'bg-blue-50 border-blue-300 border-l-blue-600 text-blue-900'
const OVERDUE_TONE = 'bg-red-50 border-red-300 border-l-red-600 text-red-900'
const DUE_TONE = 'bg-orange-50 border-orange-300 border-l-orange-500 text-orange-900'

export function activityTone(ac, li) {
  if (li.has && !li.done) return li.overdue ? OVERDUE_TONE : DUE_TONE
  const k = String(ac.activity_type || '').toLowerCase()
  const hit = TYPE_TONE.find(([w]) => k.includes(w))
  return hit ? hit[1] : OTHER_TONE
}

export const LEAD_TEXT = {
  early: 'Sớm {n} ngày',
  ontime: 'Đúng hạn',
  late: 'Muộn {n} ngày',
  left: 'Còn {n} ngày',
  today: 'Đến hạn hôm nay',
  overdue: 'Quá hạn {n} ngày',
}

export default function ActivityCard({ ac, index, open, onToggle, canEdit, onEdit, onDelete, onDone }) {
  const t = useT()
  const li = leadInfo(ac)
  const label = li.state ? t(LEAD_TEXT[li.state], { n: li.days }) : ''
  const imgs = actImages(ac)
  return (
    <div className={cx('rounded-xl border border-l-[6px] p-2.5', activityTone(ac, li))}>
      <div className="flex items-start gap-2 cursor-pointer" onClick={onToggle}>
        <span className="mt-0.5 shrink-0">{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <b>#{index + 1}</b>
            <b>{fmtDay(ac.date) || '—'}</b>
            {ac.lead_time && <span className="font-semibold">LT {fmtDay(ac.lead_time)}</span>}
            {label && <span className="px-1.5 py-0.5 rounded bg-white/80 text-[11px] font-bold">{label}</span>}
            <span className="text-slate-600 truncate">{ac.pic}</span>
            <span className="px-1.5 py-0.5 rounded border border-current/30 text-[11px] font-semibold">{ac.activity_type || 'Other'}</span>
          </div>
          <div className={cx('text-sm font-semibold text-slate-800 mt-1', open ? 'whitespace-pre-wrap' : 'truncate')}>{ac.activity || '—'}</div>
        </div>
        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <label className="flex items-center gap-1 text-[11px] font-bold">
            <input type="checkbox" checked={!!ac.task_done} disabled={!canEdit} onChange={() => onDone(ac)} />
            {t('Xong')}
          </label>
          {canEdit && <IconButton icon={Pencil} title={t('Sửa')} onClick={() => onEdit(ac)} />}
          {canEdit && <IconButton icon={Trash2} title={t('Xóa')} className="hover:text-red-600" onClick={() => onDelete(ac)} />}
        </div>
      </div>
      {open && (
        <div className="mt-2 pl-6 space-y-1.5">
          {ac.wo_number && <div className="text-xs text-slate-600">WO {ac.wo_number}</div>}
          {ac.result && (
            <div className="text-xs text-slate-700 p-2 rounded bg-white/70">
              {t('Kết quả')}: {ac.result}
            </div>
          )}
          {imgs.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {imgs.map((src, i) => (
                <img key={i} src={src} alt="" className="max-h-32 rounded border bg-white" onError={(e) => (e.target.style.display = 'none')} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
