// Bảng danh sách Pending Job: lọc theo từng cột (kiểu Excel), ẩn/hiện cột, tô đỏ job có action quá hạn.
import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Columns3, Check } from 'lucide-react'
import { cx } from '../../ui/ui.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { COLUMNS, columnValues, fmtDate, isDone, isIncomplete, jobOverdue } from '../../lib/pendingJobs.js'

/** Đóng popover khi bấm ra ngoài */
function useOutside(open, close) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const h = (e) => ref.current && !ref.current.contains(e.target) && close()
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open, close])
  return ref
}

function ColumnHead({ col, jobs, filters, setFilters, open, setOpen }) {
  const t = useT()
  const [search, setSearch] = useState('')
  const ref = useOutside(open, () => setOpen(''))
  const sel = filters[col.key] || []
  const s = search.toLowerCase()
  const list = open ? columnValues(jobs, filters, col.key).filter((v) => !s || v.toLowerCase().includes(s)).slice(0, 150) : []
  const setSel = (v) => setFilters((f) => ({ ...f, [col.key]: v }))
  const toggle = (v) => setSel(sel.includes(v) ? sel.filter((x) => x !== v) : [...sel, v])
  return (
    <th className="px-1 py-1 align-top relative bg-slate-50" style={{ width: col.w, minWidth: col.w, maxWidth: col.w }} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(open ? '' : col.key)}
        className={cx(
          'w-full flex items-center gap-1 text-left text-[11px] font-semibold px-1.5 py-1 rounded-md border',
          sel.length ? 'bg-brand-50 border-brand-600/40 text-brand-700' : 'bg-white border-slate-200 text-slate-600',
        )}
      >
        <span className="truncate">{t(col.label)}{sel.length ? ` (${sel.length})` : ''}</span>
        <ChevronDown size={12} className="ml-auto shrink-0 opacity-60" />
      </button>
      {open && (
        <div className="absolute z-30 mt-1 left-0 bg-white border border-slate-200 rounded-lg shadow-lg p-2 w-64 font-normal">
          <input
            autoFocus
            className="w-full h-7 px-2 text-xs border border-slate-300 rounded-md mb-1.5"
            placeholder={t('Tìm trong danh sách...')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="flex gap-1 mb-1.5 text-[11px]">
            <button type="button" className="px-1.5 py-0.5 rounded border border-slate-200 hover:bg-slate-50" onClick={() => setSel(list.slice())}>{t('Chọn hết')}</button>
            <button type="button" className="px-1.5 py-0.5 rounded border border-slate-200 hover:bg-slate-50" onClick={() => setSel([])}>{t('Bỏ chọn')}</button>
            <button type="button" className="ml-auto px-1.5 py-0.5 rounded border border-slate-200 hover:bg-slate-50" onClick={() => setOpen('')}>{t('Đóng')}</button>
          </div>
          <div className="max-h-56 overflow-auto text-xs">
            {list.map((v) => (
              <label key={v} className="flex items-center gap-1.5 px-1 py-0.5 rounded hover:bg-slate-50 cursor-pointer">
                <input type="checkbox" checked={sel.includes(v)} onChange={() => toggle(v)} />
                <span className="truncate" title={v}>{v}</span>
              </label>
            ))}
            {!list.length && <div className="text-slate-400 px-1 py-2">{t('Không có giá trị')}</div>}
          </div>
        </div>
      )}
    </th>
  )
}

/** Nút chọn cột hiển thị (luôn giữ ít nhất 1 cột) */
export function ColumnMenu({ colVis, setColVis }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const ref = useOutside(open, () => setOpen(false))
  const toggle = (k) =>
    setColVis((cv) => {
      const next = { ...cv, [k]: !cv[k] }
      if (!Object.values(next).some(Boolean)) next[k] = true
      return next
    })
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="h-8 px-2.5 text-xs border border-slate-300 rounded-lg bg-white inline-flex items-center gap-1 text-slate-700"
      >
        <Columns3 size={13} /> {t('Cột')}
      </button>
      {open && (
        <div className="absolute z-30 mt-1 right-0 bg-white border border-slate-200 rounded-lg shadow-lg py-1 w-40">
          {COLUMNS.map((c) => (
            <button key={c.key} type="button" onClick={() => toggle(c.key)} className="w-full flex items-center gap-2 px-3 py-1 text-xs hover:bg-slate-50">
              <span className="w-4 text-brand-600">{colVis[c.key] && <Check size={13} />}</span>
              {t(c.label)}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function StatusText({ job }) {
  const cls = isDone(job) ? 'text-emerald-700' : isIncomplete(job) ? 'text-amber-700 font-medium' : 'text-slate-700'
  return <span className={cls}>{job.woStatus}</span>
}

export default function JobTable({ jobs, allJobs, filters, setFilters, colVis, sel, onSelect, flashId }) {
  const t = useT()
  const [openCol, setOpenCol] = useState('')
  const cols = COLUMNS.filter((c) => colVis[c.key])
  const cell = (j, k) => {
    if (k === 'woStatus') return <StatusText job={j} />
    if (k === 'startDate') return fmtDate(j.startDate) || j.startDate
    if (k === 'territory') return <span className="text-indigo-700 font-medium">{j.territory || '—'}</span>
    return j[k]
  }
  return (
    <div className="overflow-auto h-full">
      <table className="text-xs" style={{ tableLayout: 'fixed', width: 'max-content', minWidth: '100%' }}>
        <thead className="sticky top-0 z-10">
          <tr>
            {cols.map((c) => (
              <ColumnHead key={c.key} col={c} jobs={allJobs} filters={filters} setFilters={setFilters} open={openCol === c.key} setOpen={setOpenCol} />
            ))}
          </tr>
        </thead>
        <tbody>
          {jobs.map((j) => {
            const od = jobOverdue(j)
            const on = sel === j.id
            return (
              <tr
                key={j.id}
                data-pj-id={j.id}
                onClick={() => onSelect(j.id)}
                className={cx(
                  'border-t border-slate-100 cursor-pointer',
                  od ? (on ? 'bg-red-200' : 'bg-red-50 hover:bg-red-100') : on ? 'bg-brand-50' : 'hover:bg-slate-50',
                  on && 'outline outline-1 outline-brand-600/40',
                  flashId === j.id && 'ring-2 ring-amber-400',
                  isDone(j) && 'text-slate-400',
                )}
              >
                {cols.map((c) => (
                  <td key={c.key} className={cx('px-2 py-1.5 truncate', c.key === 'woNumber' && 'font-semibold', od && c.key === 'woNumber' && 'text-red-700')}>
                    {cell(j, c.key)}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
      {!jobs.length && <div className="text-center text-sm text-slate-400 py-10">{t('Không có job nào khớp bộ lọc')}</div>}
    </div>
  )
}
