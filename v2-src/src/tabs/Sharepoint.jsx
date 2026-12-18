// Tab Sharepoint Job: danh sách job lấy từ file Excel xuất từ SharePoint (SO Number, EU Account, Job Description,
// Assigned, Planned Start) + nhật ký action cho từng job.
// Dữ liệu: mục `sharepoint_jobs` = { jobs, iqyUrl } (xem src/lib/sharepoint.js).
// Quyền sửa: khóa `sharepoint` HOẶC `pending` (giống bản cũ). Xóa action: chỉ admin (action chuyển vào lịch sử).
// Nhập Excel: job có trong file = Pending (cập nhật thông tin), job không còn trong file = Completed, SO mới = thêm.
import { useMemo, useRef, useState } from 'react'
import { Plus, Upload, Search, Trash2, Pencil, ArrowLeft, Link2, ListChecks, Save, X } from 'lucide-react'
import { Button, IconButton, Input, TextArea, Select, Modal, Field, Segmented, Badge, Empty, EditHistory, ViewOnlyNote, useFlash, cx } from '../ui/ui.jsx'
import { useData } from '../data/DataContext.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { useNotify } from '../lib/notify.js'
import { pushEdit, fmtDateTime } from '../data/ids.js'
import { readWorkbook, XLSX } from '../lib/excel.js'
import { useT } from '../i18n/i18n.jsx'
import { normSharepoint, normJob, newSjId, isoLocal, parseDate, fmtDate, mergeSharepoint, rowsToJobs, visibleJobs, uniqueValues, removeAction, COLS } from '../lib/sharepoint.js'

const COL_LABEL = { soNumber: 'SO', jobStatus: 'Status', jobDescription: 'Job Description', euAccount: 'EU Account', assigned: 'Assigned', plannedStart: 'Start' }
const EMPTY_FILTER = Object.fromEntries(COLS.map((c) => [c, '']))
const PANE = 'bg-white rounded-xl border border-slate-200 shadow-sm min-h-0 lg:h-[calc(100vh-230px)] lg:min-h-[460px] overflow-auto'

const StatusBadge = ({ s }) => (s === 'Completed' ? <Badge color="#047857">Completed</Badge> : <Badge color="#b45309">Pending</Badge>)

export default function Sharepoint() {
  const t = useT()
  const { data, save, backupFirst } = useData()
  const { can, isAdmin, who } = useAuth()
  const { notify } = useNotify()
  const canEdit = can('sharepoint') || can('pending')
  const members = data.cfg.members
  const sp = useMemo(() => normSharepoint(data.sharepoint_jobs), [data.sharepoint_jobs])

  const [sel, setSel] = useState('')
  const [q, setQ] = useState('')
  const [onlyPending, setOnlyPending] = useState(true)
  const [colFilter, setColFilter] = useState(EMPTY_FILTER)
  const [jobModal, setJobModal] = useState(null) // { isNew, draft } | null
  const [actDate, setActDate] = useState(isoLocal())
  const [actTxt, setActTxt] = useState('')
  const [edAct, setEdAct] = useState(null) // { id, date, content } | null
  const [msg, flash] = useFlash(4500)

  // Báo cho người khác sau 1,8 giây kể từ lần sửa cuối (giống mt4NotifyDebounced bản cũ)
  const notifyRef = useRef(notify)
  notifyRef.current = notify
  const timer = useRef(null)
  const notifyLater = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => notifyRef.current('sharepoint', 'sharepoint', 'Sharepoint Job cập nhật', who + ' đã cập nhật mục Sharepoint Job'), 1800)
  }
  function commit(next) {
    save('sharepoint_jobs', normSharepoint(next))
    notifyLater()
  }
  const patch = (id, p) => commit({ ...sp, jobs: sp.jobs.map((j) => (j.id === id ? normJob({ ...j, ...p }) : j)) })

  const nPend = sp.jobs.filter((j) => j.jobStatus !== 'Completed').length
  const nDone = sp.jobs.length - nPend
  const jobs = visibleJobs(sp.jobs, { onlyPending, q, colFilter })
  const cur = sp.jobs.find((j) => j.id === sel)
  const today = isoLocal()
  const filtered = Object.values(colFilter).some(Boolean)

  /* ---------- Job ---------- */
  function saveJob(d) {
    if (jobModal.isNew) {
      const j = normJob({ ...d, jobStatus: 'Pending', edits: pushEdit([], who, 'tạo job') })
      commit({ ...sp, jobs: [j, ...sp.jobs] })
      setSel(j.id)
    } else patch(cur.id, d)
    setJobModal(null)
  }
  function delJob(id) {
    if (!window.confirm(t('Xóa Sharepoint job này?'))) return
    commit({ ...sp, jobs: sp.jobs.filter((j) => j.id !== id) })
    if (sel === id) setSel('')
  }

  /* ---------- Action ---------- */
  function addAction() {
    const content = actTxt.trim()
    if (!content) return flash({ ok: false, text: t('Nhập nội dung action') })
    setActTxt('')
    const a = { id: newSjId(), date: parseDate(actDate) || isoLocal(), person: who, content }
    patch(cur.id, { actions: [a, ...cur.actions], edits: pushEdit(cur.edits, who, 'thêm action') })
  }
  function saveActEdit() {
    patch(cur.id, {
      actions: cur.actions.map((x) => (x.id === edAct.id ? { ...x, content: edAct.content, date: parseDate(edAct.date) || x.date } : x)),
      edits: pushEdit(cur.edits, who, 'sửa action'),
    })
    setEdAct(null)
  }
  function delAction(aid) {
    if (!window.confirm(t('Xóa action này? (vẫn xem lại được trong lịch sử)'))) return
    const p = removeAction(cur, aid, who)
    if (p) patch(cur.id, { ...p, edits: pushEdit(cur.edits, who, 'xóa action') })
  }

  /* ---------- Nhập Excel / xóa data ---------- */
  async function importFile(file) {
    if (!file) return
    if (file.name.toLowerCase().endsWith('.iqy')) return flash({ ok: false, text: t('File .iqy: mở bằng Excel → Save as .xlsx rồi nhập Excel tại đây.') })
    try {
      const wb = await readWorkbook(file)
      const ws = wb.Sheets[wb.SheetNames[0]]
      const rows = ws ? XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' }) : []
      const res = rowsToJobs(rows, members)
      if (res.error === 'empty') return flash({ ok: false, text: t('File trống') })
      if (res.error) return flash({ ok: false, text: t('Không thấy cột SO Number / Job Description. Tiêu đề:') + ' ' + res.header })
      if (!(await backupFirst('sharepoint-import')).ok) return flash({ ok: false, text: t('Không sao lưu được lên cloud nên đã dừng để an toàn. Kiểm tra mạng rồi thử lại.') })
      const m = mergeSharepoint(sp, { jobs: res.jobs, iqyUrl: sp.iqyUrl })
      commit({ jobs: m.jobs, iqyUrl: m.iqyUrl })
      const st = m.stats
      const parts = [t('Đã nhập {n} dòng', { n: res.jobs.length })]
      if (st.addedJobs) parts.push(t('+{n} job mới (Pending)', { n: st.addedJobs }))
      if (st.matchedJobs) parts.push(t('{n} cập nhật (Pending)', { n: st.matchedJobs }))
      if (st.updatedDesc) parts.push(t('{n} Job Description đổi', { n: st.updatedDesc }))
      if (st.completedJobs) parts.push(t('{n} → Completed (không còn trong file)', { n: st.completedJobs }))
      flash({ ok: true, text: parts.join(' · ') })
    } catch (err) {
      flash({ ok: false, text: t('Lỗi file') + ': ' + (err.message || err) })
    }
  }
  async function clearData() {
    if (!sp.jobs.length) return flash({ ok: false, text: t('Không có data để xóa') })
    if (!window.confirm(t('Xóa toàn bộ Sharepoint Job?'))) return
    if (!(await backupFirst('sharepoint-clear')).ok) return flash({ ok: false, text: t('Không sao lưu được lên cloud nên đã dừng để an toàn. Kiểm tra mạng rồi thử lại.') })
    commit({ jobs: [], iqyUrl: sp.iqyUrl })
    setSel('')
    flash({ ok: true, text: t('Đã xóa toàn bộ Sharepoint Job data') })
  }

  return (
    <div className="space-y-3">
      <ViewOnlyNote show={!canEdit} />

      {/* Thanh công cụ */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input className="h-8 pl-8 w-60 text-xs" placeholder={t('Tìm SO / account / assigned…')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Segmented
          size="sm"
          value={onlyPending ? 'p' : 'all'}
          onChange={(v) => setOnlyPending(v === 'p')}
          options={[
            { value: 'p', label: `Pending (${nPend})` },
            { value: 'all', label: `${t('Tất cả')} (${nPend + nDone})` },
          ]}
        />
        {filtered && (
          <Button size="sm" variant="ghost" icon={X} onClick={() => setColFilter(EMPTY_FILTER)}>
            {t('Bỏ lọc cột')}
          </Button>
        )}
        {canEdit && (
          <div className="flex flex-wrap gap-2 ml-auto">
            <Button size="sm" variant="primary" icon={Plus} onClick={() => setJobModal({ isNew: true, draft: { soNumber: '', euAccount: '', jobDescription: '', assigned: members[0] || '', plannedStart: isoLocal() } })}>
              Job
            </Button>
            <label className="inline-flex items-center gap-1 h-7 px-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 font-medium cursor-pointer hover:bg-slate-50">
              <Upload size={13} />
              {t('Nhập Excel')}
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.iqy"
                className="hidden"
                onChange={(e) => {
                  importFile(e.target.files && e.target.files[0])
                  e.target.value = ''
                }}
              />
            </label>
            <Button size="sm" variant="danger" icon={Trash2} onClick={clearData}>
              {t('Xóa data')}
            </Button>
          </div>
        )}
      </div>
      {msg && <div className={cx('text-sm font-medium', msg.ok ? 'text-emerald-700' : 'text-red-600')}>{msg.text}</div>}
      {sp.iqyUrl && (
        <div className="text-[11px] text-slate-500 truncate flex items-center gap-1">
          <Link2 size={12} className="shrink-0" />
          IQY:{' '}
          <a href={sp.iqyUrl} target="_blank" rel="noreferrer" className="text-brand-600 underline truncate">
            {sp.iqyUrl}
          </a>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Danh sách job */}
        <div className={cx(PANE, sel && 'hidden lg:block')}>
          <table className="w-full text-xs">
            <thead className="sticky top-0 z-10 bg-slate-50 text-slate-500 text-left">
              <tr>
                {COLS.map((c) => (
                  <th key={c} className="px-2 pt-2 pb-1 font-semibold whitespace-nowrap">
                    {COL_LABEL[c]}
                  </th>
                ))}
                <th className="px-2 pt-2 pb-1 font-semibold">Actions</th>
              </tr>
              {/* Lọc theo cột: gõ chữ hoặc chọn giá trị gợi ý */}
              <tr className="border-b border-slate-200">
                {COLS.map((c) => (
                  <th key={c} className="px-1 pb-1.5 font-normal">
                    <input
                      list={'sp-col-' + c}
                      value={colFilter[c]}
                      onChange={(e) => setColFilter((f) => ({ ...f, [c]: e.target.value }))}
                      placeholder={t('Lọc…')}
                      className={cx(
                        'w-full h-6 px-1.5 rounded border text-[11px] bg-white',
                        c === 'jobDescription' ? 'min-w-[140px]' : 'min-w-[70px]',
                        colFilter[c] ? 'border-brand-400 bg-brand-50' : 'border-slate-200',
                      )}
                    />
                    <datalist id={'sp-col-' + c}>
                      {uniqueValues(sp.jobs, c).slice(0, 80).map((v) => (
                        <option key={v} value={v} />
                      ))}
                    </datalist>
                  </th>
                ))}
                <th />
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => {
                const late = j.jobStatus !== 'Completed' && j.plannedStart && j.plannedStart < today
                return (
                  <tr key={j.id} onClick={() => setSel(j.id)} className={cx('border-b border-slate-100 cursor-pointer hover:bg-slate-50', sel === j.id && 'bg-brand-50')}>
                    <td className="px-2 py-1.5 font-semibold whitespace-nowrap">{j.soNumber || <span className="text-slate-400">—</span>}</td>
                    <td className="px-2 py-1.5">
                      <StatusBadge s={j.jobStatus} />
                    </td>
                    <td className="px-2 py-1.5 max-w-[240px] truncate" title={j.jobDescription}>
                      {j.jobDescription}
                    </td>
                    <td className="px-2 py-1.5">{j.euAccount}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{j.assigned}</td>
                    <td className={cx('px-2 py-1.5 whitespace-nowrap', late && 'text-red-600 font-semibold')} title={late ? t('Đã qua ngày bắt đầu mà job vẫn Pending') : undefined}>
                      {fmtDate(j.plannedStart)}
                    </td>
                    <td className="px-2 py-1.5 text-center">{j.actions.length || ''}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!jobs.length && (
            <Empty icon={ListChecks}>{sp.jobs.length ? t('Không có job khớp bộ lọc') : t('Chưa có job. Nhập file Excel xuất từ SharePoint (mở .iqy bằng Excel → Save as .xlsx).')}</Empty>
          )}
        </div>

        {/* Chi tiết job */}
        <div className={cx(PANE, 'p-3', !sel && 'hidden lg:block')}>
          {!cur ? (
            <Empty icon={ListChecks}>{t('Chọn một job để xem chi tiết và action')}</Empty>
          ) : (
            <div className="space-y-3 text-sm">
              <Button size="sm" variant="ghost" icon={ArrowLeft} className="lg:hidden" onClick={() => setSel('')}>
                {t('Danh sách job')}
              </Button>

              <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-slate-800">SO {cur.soNumber || t('(chưa có số)')}</div>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      <StatusBadge s={cur.jobStatus} />
                      <span className="text-[11px] text-slate-400">{t('(trạng thái tự cập nhật khi nhập Excel)')}</span>
                    </div>
                  </div>
                  {canEdit && (
                    <>
                      <Button size="sm" icon={Pencil} onClick={() => setJobModal({ isNew: false, draft: { ...cur } })}>
                        {t('Sửa')}
                      </Button>
                      <IconButton icon={Trash2} title={t('Xóa job')} className="hover:text-red-600" onClick={() => delJob(cur.id)} />
                    </>
                  )}
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 mt-3 text-xs">
                  <dt className="text-slate-500">EU Account</dt>
                  <dd className="text-slate-800">{cur.euAccount || '—'}</dd>
                  <dt className="text-slate-500">Assigned</dt>
                  <dd className="text-slate-800">{cur.assigned || '—'}</dd>
                  <dt className="text-slate-500">Planned Start</dt>
                  <dd className={cx(cur.jobStatus !== 'Completed' && cur.plannedStart && cur.plannedStart < today ? 'text-red-600 font-semibold' : 'text-slate-800')}>
                    {fmtDate(cur.plannedStart) || '—'}
                  </dd>
                  <dt className="text-slate-500">Job Description</dt>
                  <dd className="text-slate-800 whitespace-pre-wrap">{cur.jobDescription || '—'}</dd>
                </dl>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-500 mb-1.5">Actions ({cur.actions.length})</div>
                {canEdit && (
                  <div className="flex flex-wrap items-end gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2 mb-2">
                    <Field label={t('Ngày')}>
                      <Input type="date" className="h-8 w-36" value={actDate} onChange={(e) => setActDate(e.target.value)} />
                    </Field>
                    <Field label={t('Nội dung')} className="flex-1 min-w-[160px]">
                      <Input
                        className="h-8"
                        value={actTxt}
                        placeholder={t('Enter để thêm')}
                        onChange={(e) => setActTxt(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
                          e.preventDefault()
                          addAction()
                        }}
                      />
                    </Field>
                    <Button size="sm" variant="primary" className="h-8" onClick={addAction}>
                      {t('Thêm')}
                    </Button>
                    <div className="w-full text-[11px] text-slate-400">
                      {t('Người nhập')}: <b className="text-slate-600">{who}</b>
                    </div>
                  </div>
                )}
                {!cur.actions.length && <div className="text-xs text-slate-400">{t('Chưa có action')}</div>}
                <div className="space-y-1.5">
                  {cur.actions.map((a) =>
                    edAct && edAct.id === a.id ? (
                      <div key={a.id} className="border border-brand-300 rounded-lg p-2 bg-white space-y-1.5">
                        <Input type="date" className="h-8 w-36" value={edAct.date} onChange={(e) => setEdAct({ ...edAct, date: e.target.value })} />
                        <TextArea rows={2} value={edAct.content} onChange={(e) => setEdAct({ ...edAct, content: e.target.value })} />
                        <div className="flex gap-2">
                          <Button size="sm" variant="success" icon={Save} onClick={saveActEdit}>
                            {t('Lưu')}
                          </Button>
                          <Button size="sm" onClick={() => setEdAct(null)}>
                            {t('Hủy')}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div key={a.id} className="border border-sky-200 bg-sky-50 rounded-lg p-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-700">
                            {fmtDate(a.date)} · {a.person}
                          </span>
                          <div className="ml-auto flex">
                            {canEdit && <IconButton icon={Pencil} title={t('Sửa')} onClick={() => setEdAct({ id: a.id, date: a.date || isoLocal(), content: a.content })} />}
                            {isAdmin && <IconButton icon={Trash2} title={t('Xóa (admin)')} className="hover:text-red-600" onClick={() => delAction(a.id)} />}
                          </div>
                        </div>
                        <div className="text-slate-700 whitespace-pre-wrap mt-0.5">{a.content}</div>
                      </div>
                    ),
                  )}
                </div>
              </div>

              {isAdmin && (
                <div>
                  <EditHistory items={cur.edits} />
                  {cur.history.length > 0 && (
                    <details className="mt-2 text-[11px]">
                      <summary className="cursor-pointer text-slate-500 underline">
                        {t('Action đã xóa')} ({cur.history.length})
                      </summary>
                      <ul className="mt-1 border border-slate-100 rounded-lg divide-y divide-slate-100">
                        {cur.history.map((h) => (
                          <li key={h.id + h.deletedAt} className="px-2 py-1">
                            <span className="text-slate-400">{fmtDate(h.date)} · {h.person}:</span> <span className="line-through text-slate-600">{h.content}</span>
                            <div className="text-slate-400">
                              {t('Xóa bởi')} {h.deletedBy} · {fmtDateTime(h.deletedAt)}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {jobModal && <JobModal isNew={jobModal.isNew} initial={jobModal.draft} members={members} onSave={saveJob} onClose={() => setJobModal(null)} />}
    </div>
  )
}

/** Form tạo / sửa thông tin job (trạng thái không sửa tay — do file Excel quyết định) */
function JobModal({ isNew, initial, members, onSave, onClose }) {
  const t = useT()
  const [d, setD] = useState(() => ({
    soNumber: initial.soNumber || '',
    euAccount: initial.euAccount || '',
    jobDescription: initial.jobDescription || '',
    assigned: initial.assigned || '',
    plannedStart: initial.plannedStart || '',
  }))
  const set = (k, v) => setD((x) => ({ ...x, [k]: v }))
  const assignedOpts = [d.assigned && !members.includes(d.assigned) ? d.assigned : '', ...members].map((m) => ({ value: m, label: m || '—' }))
  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? t('Job mới') : t('Sửa job')}
      footer={
        <>
          <Button onClick={onClose}>{t('Hủy')}</Button>
          <Button variant="primary" onClick={() => onSave(d)}>
            {isNew ? t('Tạo job') : t('Lưu')}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="SO Number">
          <Input autoFocus value={d.soNumber} onChange={(e) => set('soNumber', e.target.value)} />
        </Field>
        <Field label="Assigned">
          <Select value={d.assigned} onChange={(e) => set('assigned', e.target.value)} options={assignedOpts} />
        </Field>
        <Field label="EU Account Name" className="col-span-2">
          <Input value={d.euAccount} onChange={(e) => set('euAccount', e.target.value)} />
        </Field>
        <Field label="Planned Start Date">
          <Input type="date" value={d.plannedStart} onChange={(e) => set('plannedStart', e.target.value)} />
        </Field>
        <Field label="Job Description" className="col-span-2">
          <TextArea rows={3} value={d.jobDescription} onChange={(e) => set('jobDescription', e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
