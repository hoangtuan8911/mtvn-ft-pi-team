// Tab Issues: theo dõi sự cố theo Khách hàng → Case → Activity.
// Dữ liệu: mục `issues` = { version: 2, settings: { case_types, activity_types }, customers } (xem src/lib/issues.js).
// Quyền sửa: khóa `issues`. Không có quyền → chỉ xem (vẫn xuất Excel được).
// Máy tính: 3 cột cạnh nhau. Điện thoại: từng bước Khách hàng → Case → Chi tiết, có nút quay lại.
import { useMemo, useRef, useState } from 'react'
import { Plus, Download, Upload, Search, Trash2, Pencil, ArrowLeft, ExternalLink, Building2, Ticket, AlertTriangle } from 'lucide-react'
import { Button, IconButton, Input, Modal, Field, Segmented, Badge, Empty, EditHistory, ViewOnlyNote, useFlash, cx } from '../ui/ui.jsx'
import { useData } from '../data/DataContext.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { useNotify } from '../lib/notify.js'
import { pushEdit } from '../data/ids.js'
import { downloadWorkbook } from '../lib/excel.js'
import { useT } from '../i18n/i18n.jsx'
import {
  normIssues, newIssueId, localToday, fmtDay, caseLink, isCaseOverdue, countCases, customerNames, casesOf,
  casePatchFromDraft, newActivity, donePatch, sortActivities, issuesFromFile, mergeIssuesOnlineFirst, exportSheets,
} from '../lib/issues.js'
import CaseModal from './issues/CaseModal.jsx'
import ActivityModal from './issues/ActivityModal.jsx'
import ActivityCard from './issues/ActivityCard.jsx'

const statusColor = (s) => (s === 'Fixed' ? '#16a34a' : '#d97706')
const COL = 'bg-white rounded-xl border border-slate-200 shadow-sm min-h-0 lg:h-[calc(100vh-230px)] lg:min-h-[460px] overflow-auto'

export default function Issues() {
  const t = useT()
  const { data, save } = useData()
  const { can, isAdmin, who } = useAuth()
  const { notify } = useNotify()
  const canEdit = can('issues')
  const members = data.cfg.members
  const issues = useMemo(() => normIssues(data.issues), [data.issues])

  const [cust, setCust] = useState('')
  const [cid, setCid] = useState('')
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [openAct, setOpenAct] = useState('')
  const [custModal, setCustModal] = useState(null) // tên đang nhập | null
  const [caseModal, setCaseModal] = useState(null) // { isNew, draft } | null
  const [actModal, setActModal] = useState(null) // { isNew, draft } | null
  const [msg, flash] = useFlash(3500)

  // Báo cho người khác sau 1,8 giây kể từ lần sửa cuối (giống mt4NotifyDebounced bản cũ)
  const notifyRef = useRef(notify)
  notifyRef.current = notify
  const timer = useRef(null)
  const notifyLater = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => notifyRef.current('issues', 'issues', 'Issues cập nhật', who + ' đã cập nhật mục Issues'), 1800)
  }

  /** Sửa trên bản sao rồi lưu cả mục */
  function update(fn) {
    const next = normIssues(data.issues)
    fn(next)
    save('issues', next)
    notifyLater()
  }

  const counts = countCases(issues)
  const names = customerNames(issues, q, filter)
  const curC = cust ? issues.customers[cust] : null
  const cases = casesOf(curC, filter)
  const curK = curC && cid ? (curC.cases || {})[cid] : null
  const step = !cust ? 'cust' : !curK ? 'cases' : 'detail'

  const pickCust = (nm) => {
    setCust(nm)
    setCid('')
  }

  /* ---------- Khách hàng ---------- */
  function addCustomer() {
    const nm = String(custModal || '').trim()
    if (!nm) return
    if (!issues.customers[nm]) update((n) => (n.customers[nm] = { cases: {} }))
    setCustModal(null)
    pickCust(nm)
  }
  function delCustomer(nm) {
    if (!window.confirm(t('Xóa khách hàng "{n}" và mọi case?', { n: nm }))) return
    update((n) => delete n.customers[nm])
    if (cust === nm) pickCust('')
  }

  /* ---------- Case ---------- */
  function openNewCase() {
    setCaseModal({ isNew: true, draft: { title: '', case_type: issues.settings.case_types[0] || 'Other', status: 'Pending', case_link: '', devices: [] } })
  }
  function openEditCase() {
    setCaseModal({
      isNew: false,
      draft: {
        title: curK.title || '',
        case_type: curK.case_type || 'Other',
        status: curK.status || 'Pending',
        case_link: caseLink(curK),
        devices: (curK.devices || []).map((d) => ({ ...d })),
      },
    })
  }
  function saveCase(draft) {
    const patch = casePatchFromDraft(draft)
    if (caseModal.isNew) {
      const id = newIssueId()
      update((n) => {
        const c = n.customers[cust]
        c.cases = c.cases || {}
        c.cases[id] = { ...patch, created_at: localToday(), activities: [], edit_log: pushEdit([], who, 'tạo case') }
      })
      setCid(id)
    } else {
      update((n) => {
        const k = n.customers[cust].cases[cid]
        Object.assign(k, patch, { edit_log: pushEdit(k.edit_log, who, 'sửa case / thiết bị / link') })
      })
    }
    setCaseModal(null)
  }
  function delCase(id) {
    if (!window.confirm(t('Xóa case này?'))) return
    update((n) => delete n.customers[cust].cases[id])
    if (cid === id) setCid('')
  }

  /* ---------- Activity ---------- */
  function editActs(fn, what) {
    update((n) => {
      const k = n.customers[cust].cases[cid]
      k.activities = fn(k.activities || [])
      k.edit_log = pushEdit(k.edit_log, who, what)
    })
  }
  function saveActivity(draft) {
    if (actModal.isNew) editActs((list) => [draft, ...list], 'thêm activity')
    else editActs((list) => list.map((a) => (a.id === draft.id ? { ...a, ...draft } : a)), 'sửa activity')
    setActModal(null)
  }
  function delActivity(ac) {
    if (!window.confirm(t('Xóa activity này?'))) return
    editActs((list) => list.filter((a) => a.id !== ac.id), 'xóa activity')
  }
  function toggleDone(ac) {
    const done = !ac.task_done
    editActs((list) => list.map((a) => (a.id === ac.id ? { ...a, ...donePatch(a, done) } : a)), done ? 'done activity' : 'mở lại activity')
  }

  /* ---------- Nhập / xuất ---------- */
  function importJson(file) {
    if (!file) return
    file
      .text()
      .then((txt) => {
        save('issues', mergeIssuesOnlineFirst(data.issues, issuesFromFile(JSON.parse(txt))))
        notifyLater()
        flash({ ok: true, text: t('Đã đồng bộ. Dữ liệu đang online được giữ; chỉ thêm mục chưa có.') })
      })
      .catch((err) => flash({ ok: false, text: t('Lỗi import') + ': ' + (err.message || err) }))
  }
  function exportExcel() {
    const { cases: c, acts } = exportSheets(issues)
    downloadWorkbook('MT_Issues_' + localToday() + '.xlsx', [
      { name: 'Cases', rows: c },
      { name: 'Activities', rows: acts },
    ])
  }

  const filterOpts = [
    { value: 'all', label: `${t('Tất cả')} (${counts.all})` },
    { value: 'pending', label: `Pending (${counts.pending})` },
    { value: 'overdue', label: <span className={counts.overdue ? 'text-red-600 font-semibold' : ''}>{`${t('Quá hạn')} (${counts.overdue})`}</span> },
    { value: 'done', label: `${t('Xong')} (${counts.done})` },
  ]

  return (
    <div className="space-y-3">
      <ViewOnlyNote show={!canEdit} />

      {/* Thanh công cụ */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input className="h-8 pl-8 w-60 text-xs" placeholder={t('Tìm khách hàng / case…')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Segmented size="sm" value={filter} onChange={setFilter} options={filterOpts} />
        <div className="flex flex-wrap gap-2 ml-auto">
          <Button size="sm" icon={Download} onClick={exportExcel}>
            {t('Xuất Excel')}
          </Button>
          {canEdit && (
            <label
              className="inline-flex items-center gap-1 h-7 px-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 font-medium cursor-pointer hover:bg-slate-50"
              title={t('Nhập file JSON từ app cũ; dữ liệu online được giữ, chỉ thêm mục chưa có')}
            >
              <Upload size={13} />
              {t('Đồng bộ dữ liệu cũ')}
              <input
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  importJson(e.target.files && e.target.files[0])
                  e.target.value = ''
                }}
              />
            </label>
          )}
          {canEdit && (
            <Button size="sm" variant="primary" icon={Plus} onClick={() => setCustModal('')}>
              {t('Khách hàng')}
            </Button>
          )}
        </div>
      </div>
      {msg && <div className={cx('text-sm font-medium', msg.ok ? 'text-emerald-700' : 'text-red-600')}>{msg.text}</div>}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[230px_270px_1fr]">
        {/* Cột 1: khách hàng */}
        <div className={cx(COL, step !== 'cust' && 'hidden lg:block')}>
          <div className="px-3 py-2 text-xs font-semibold text-slate-500 border-b border-slate-100 sticky top-0 bg-white">{t('Khách hàng')}</div>
          {names.map((nm) => {
            const all = Object.values((issues.customers[nm] || {}).cases || {})
            const over = all.filter((k) => isCaseOverdue(k)).length
            return (
              <div
                key={nm}
                onClick={() => pickCust(nm)}
                className={cx('group px-3 py-2 border-b border-slate-100 cursor-pointer hover:bg-slate-50', cust === nm && 'bg-brand-50')}
              >
                <div className="flex items-center gap-1">
                  <span className="text-sm font-semibold text-slate-800 truncate flex-1">{nm}</span>
                  {canEdit && (
                    <IconButton
                      icon={Trash2}
                      title={t('Xóa khách hàng')}
                      className="lg:opacity-0 lg:group-hover:opacity-100 hover:text-red-600"
                      onClick={(e) => {
                        e.stopPropagation()
                        delCustomer(nm)
                      }}
                    />
                  )}
                </div>
                <div className="text-[11px] text-slate-400 flex gap-2">
                  <span>{all.length} case</span>
                  {over > 0 && <span className="text-red-600 font-semibold">{over} {t('quá hạn')}</span>}
                </div>
              </div>
            )
          })}
          {!names.length && <Empty icon={Building2}>{t('Chưa có khách hàng')}</Empty>}
        </div>

        {/* Cột 2: case của khách hàng */}
        <div className={cx(COL, step !== 'cases' && 'hidden lg:block')}>
          <div className="px-3 py-2 text-xs font-semibold text-slate-500 border-b border-slate-100 sticky top-0 bg-white flex items-center gap-1">
            <IconButton icon={ArrowLeft} title={t('Quay lại')} className="lg:hidden" onClick={() => pickCust('')} />
            <span className="truncate flex-1">{cust || 'Case'}</span>
            {cust && canEdit && (
              <Button size="sm" variant="ghost" icon={Plus} onClick={openNewCase}>
                Case
              </Button>
            )}
          </div>
          {!cust && <Empty>{t('Chọn khách hàng')}</Empty>}
          {cust && !cases.length && <Empty icon={Ticket}>{t('Không có case')}</Empty>}
          {cases.map(([id, k]) => (
            <div
              key={id}
              onClick={() => setCid(id)}
              className={cx('group px-3 py-2 border-b border-slate-100 cursor-pointer hover:bg-slate-50', cid === id && 'bg-brand-50')}
            >
              <div className="flex items-start gap-1">
                <span className="text-sm font-semibold text-slate-800 flex-1">{k.title}</span>
                {canEdit && (
                  <IconButton
                    icon={Trash2}
                    title={t('Xóa case')}
                    className="lg:opacity-0 lg:group-hover:opacity-100 hover:text-red-600"
                    onClick={(e) => {
                      e.stopPropagation()
                      delCase(id)
                    }}
                  />
                )}
              </div>
              <div className="text-[11px] flex flex-wrap gap-2 mt-0.5">
                <span className="font-semibold" style={{ color: statusColor(k.status) }}>{k.status}</span>
                {isCaseOverdue(k) && <span className="text-red-600 font-semibold">{t('Quá hạn')}</span>}
                <span className="text-slate-400">{k.case_type}</span>
                <span className="text-slate-400">{fmtDay(k.created_at)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Cột 3: chi tiết case */}
        <div className={cx(COL, 'p-3', step !== 'detail' && 'hidden lg:block')}>
          {!curK ? (
            <Empty icon={Ticket}>{t('Chọn một case để xem chi tiết')}</Empty>
          ) : (
            <div className="space-y-3">
              <Button size="sm" variant="ghost" icon={ArrowLeft} className="lg:hidden" onClick={() => setCid('')}>
                {t('Danh sách case')}
              </Button>

              <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-base font-bold text-slate-800">{curK.title}</div>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      <Badge color={statusColor(curK.status)}>{curK.status}</Badge>
                      {isCaseOverdue(curK) && (
                        <Badge color="#dc2626">
                          <AlertTriangle size={11} className="mr-1" />
                          {t('Quá hạn (> 7 ngày)')}
                        </Badge>
                      )}
                      <Badge>{curK.case_type}</Badge>
                      {curK.created_at && <Badge>{t('Tạo')} {fmtDay(curK.created_at)}</Badge>}
                    </div>
                    {caseLink(curK) ? (
                      <a href={caseLink(curK)} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex items-center gap-1 text-xs text-brand-600 underline break-all">
                        <ExternalLink size={12} className="shrink-0" />
                        {caseLink(curK)}
                      </a>
                    ) : (
                      <div className="text-[11px] text-slate-400 mt-1.5">{t('Chưa có link Case')}</div>
                    )}
                  </div>
                  {canEdit && (
                    <Button size="sm" icon={Pencil} onClick={openEditCase}>
                      {t('Sửa')}
                    </Button>
                  )}
                </div>

                <div className="text-xs font-semibold text-slate-500 mt-3 mb-1">{t('Thiết bị')}</div>
                {(curK.devices || []).length ? (
                  curK.devices.map((dv) => (
                    <div key={dv.device_id} className="flex items-center gap-2 text-xs py-1 border-b border-slate-100 last:border-0">
                      <span className="font-semibold text-slate-800">{dv.device}</span>
                      <span className="text-slate-400">{dv.serial}</span>
                      <span className="ml-auto font-semibold" style={{ color: statusColor(dv.status) }}>{dv.status}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-slate-400">{t('Chưa có thiết bị')}</div>
                )}
                {isAdmin && <EditHistory items={curK.edit_log} />}
              </div>

              <div>
                <div className="flex items-center mb-2">
                  <span className="text-xs font-semibold text-slate-500">Activity ({(curK.activities || []).length})</span>
                  {canEdit && (
                    <Button size="sm" variant="primary" icon={Plus} className="ml-auto" onClick={() => setActModal({ isNew: true, draft: newActivity(issues, who) })}>
                      Activity
                    </Button>
                  )}
                </div>
                {!(curK.activities || []).length && <div className="text-xs text-slate-400">{t('Chưa có activity')}</div>}
                <div className="space-y-2">
                  {sortActivities(curK.activities).map((ac, i) => (
                    <ActivityCard
                      key={ac.id || i}
                      ac={ac}
                      index={i}
                      open={openAct === ac.id}
                      onToggle={() => setOpenAct(openAct === ac.id ? '' : ac.id)}
                      canEdit={canEdit}
                      onEdit={(a) => setActModal({ isNew: false, draft: a })}
                      onDelete={delActivity}
                      onDone={toggleDone}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {custModal != null && (
        <Modal
          open
          onClose={() => setCustModal(null)}
          title={t('Thêm khách hàng')}
          footer={
            <>
              <Button onClick={() => setCustModal(null)}>{t('Hủy')}</Button>
              <Button variant="primary" onClick={addCustomer}>
                {t('Thêm')}
              </Button>
            </>
          }
        >
          <Field label={t('Tên khách hàng')}>
            <Input autoFocus value={custModal} onChange={(e) => setCustModal(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addCustomer()} />
          </Field>
        </Modal>
      )}
      {caseModal && <CaseModal isNew={caseModal.isNew} initial={caseModal.draft} caseTypes={issues.settings.case_types} onSave={saveCase} onClose={() => setCaseModal(null)} />}
      {actModal && (
        <ActivityModal
          isNew={actModal.isNew}
          initial={actModal.draft}
          activityTypes={issues.settings.activity_types}
          members={members}
          onSave={saveActivity}
          onClose={() => setActModal(null)}
        />
      )}
    </div>
  )
}
