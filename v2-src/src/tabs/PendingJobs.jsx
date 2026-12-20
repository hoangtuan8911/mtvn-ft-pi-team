// Tab Pending Job: theo dõi các Work Order (WO) chưa xong và các action theo dõi (có lead-time / hạn).
// Dữ liệu: `pending_jobs` = { jobs, lastImport }, điểm khôi phục `pending_jobs_rp` = { points },
//          `notifications` (báo cho người khác khi sửa, và báo action quá hạn).
// Quyền: can('pending') = thêm / sửa / import / khôi phục; admin thêm: xóa action, xóa toàn bộ, xem lịch sử sửa.
// Logic thuần (chuẩn hóa, gộp Excel, quá hạn, điểm khôi phục) ở src/lib/pendingJobs.js.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, Plus, FileSpreadsheet, History, Trash2, FilterX, ClipboardList } from 'lucide-react'
import { Card, Button, Input, ViewOnlyNote, useFlash, FlashText, cx } from '../ui/ui.jsx'
import { useData } from '../data/DataContext.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { useNotify } from '../lib/notify.js'
import { useNav } from '../lib/NavContext.jsx'
import { userCanAccess } from '../lib/auth.js'
import { normNotifications } from '../data/normalize.js'
import { pushEdit } from '../data/ids.js'
import { readWorkbook, sheetRows } from '../lib/excel.js'
import { useT } from '../i18n/i18n.jsx'
import {
  normPending, normJob, visibleJobs, emptyFilters, incompleteStatuses, PI_TERRITORIES, sameSet, COLUMNS,
  findFocusJob, scanOverdue, parseImport, mergeImport, lastImportLabel, readPoints, addPoint, mergePoints,
  loadLocalPoints, saveLocalPoints, fmtStamp, rpLabel, todayIso, newActionId,
} from '../lib/pendingJobs.js'
import JobTable, { ColumnMenu } from './pendingJobs/JobTable.jsx'
import JobDetail from './pendingJobs/JobDetail.jsx'
import JobForm from './pendingJobs/JobForm.jsx'
import RestoreModal from './pendingJobs/RestoreModal.jsx'

const COLVIS_KEY = 'v2_pj_colvis'
const RP_THROTTLE_MS = 30000 // sửa thường: tối đa 1 điểm khôi phục / 30 giây (thao tác lớn thì luôn chụp)
let lastPointAt = 0
let lastScanAt = 0

function loadColVis() {
  const def = Object.fromEntries(COLUMNS.map((c) => [c.key, true]))
  try {
    const o = JSON.parse(localStorage.getItem(COLVIS_KEY) || 'null') || {}
    const out = { ...def }
    Object.keys(def).forEach((k) => typeof o[k] === 'boolean' && (out[k] = o[k]))
    if (!Object.values(out).some(Boolean)) out.woNumber = true
    return out
  } catch {
    return def
  }
}

const jobLabel = (j) => {
  const wo = String(j?.woNumber || '').trim()
  const ship = String(j?.shipTo || '').trim()
  return wo && ship ? `WO ${wo} · ${ship}` : wo ? `WO ${wo}` : ship || 'job'
}

export default function PendingJobs() {
  const t = useT()
  const { data, save, loaded, backupFirst } = useData()
  const { isAdmin, users, profiles, can, who } = useAuth()
  const { notify } = useNotify()
  const { focus } = useNav()
  const canEdit = can('pending')
  const members = data.cfg.members
  const pj = useMemo(() => normPending(data.pending_jobs), [data.pending_jobs])
  const cloudPoints = useMemo(() => readPoints(data.pending_jobs_rp), [data.pending_jobs_rp])

  const [sel, setSel] = useState('')
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState(emptyFilters)
  const [seeded, setSeeded] = useState(false)
  const [colVis, setColVis] = useState(loadColVis)
  const [form, setForm] = useState(null) // { job, isNew }
  const [rpList, setRpList] = useState(null) // danh sách điểm khôi phục khi mở hộp chọn
  const [flashId, setFlashId] = useState('')
  const [msg, flash] = useFlash()
  const focusDone = useRef(null)
  const askedRestore = useRef(false)

  const ready = (...paths) => paths.every((p) => loaded.includes(p))

  useEffect(() => {
    try {
      localStorage.setItem(COLVIS_KEY, JSON.stringify(colVis))
    } catch {}
  }, [colVis])

  // ---------- Lưu + điểm khôi phục ----------

  /**
   * Ghi cả mục pending_jobs. Trước khi ghi, chụp dữ liệu hiện tại thành điểm khôi phục:
   * force = luôn chụp (thêm/xóa job, action, import, xóa toàn bộ, khôi phục); không force = tối đa 1 lần / 30 giây.
   * Số job giảm → luôn chụp ('before-shrink', bản cũ làm ở hàm lưu chung). Điểm trùng hệt điểm mới nhất thì bỏ qua.
   */
  function commit(next, { reason = 'edit', force = false } = {}) {
    let pts = cloudPoints.length ? cloudPoints : loadLocalPoints()
    let changed = false
    const tryAdd = (why) => {
      const r = addPoint(pts, pj.jobs, why)
      if (r) (pts = r), (changed = true)
      return !!r
    }
    if ((force || Date.now() - lastPointAt >= RP_THROTTLE_MS) && tryAdd(reason)) lastPointAt = Date.now()
    if (next.jobs.length < pj.jobs.length) tryAdd('before-shrink')
    if (changed) {
      save('pending_jobs_rp', { points: pts })
      saveLocalPoints(pts)
    }
    save('pending_jobs', normPending(next))
  }

  const notifyJob = (job, title, body) => notify('pending', 'pendingjobs', title, body, { jobId: job?.id || '' })

  // ---------- Job ----------

  const cur = pj.jobs.find((j) => j.id === sel)

  function patchJob(id, p, opt) {
    commit({ ...pj, jobs: pj.jobs.map((j) => (j.id === id ? normJob({ ...j, ...p }) : j)) }, opt)
  }

  function saveForm(d) {
    if (form.isNew) {
      const j = normJob({ ...d, edits: pushEdit([], who, 'tạo job') })
      commit({ ...pj, jobs: [j, ...pj.jobs] }, { reason: 'before-add-job', force: true })
      setSel(j.id)
      notifyJob(j, 'Pending Job · Job mới', `${who} đã tạo pending job mới`)
    } else {
      patchJob(d.id, d)
      const lab = jobLabel(d)
      notifyJob(d, `Pending Job · ${lab}`, `${who} đã sửa thông tin ${lab}`)
    }
    setForm(null)
  }

  function deleteJob(job) {
    if (!window.confirm(t('Xóa pending job này?'))) return
    commit({ ...pj, jobs: pj.jobs.filter((j) => j.id !== job.id) }, { reason: 'before-del-job', force: true })
    setSel('')
    notifyJob(job, 'Pending Job · Xóa job', `${who} đã xóa` + (job.woNumber ? ` WO ${job.woNumber}` : ' một pending job'))
  }

  // ---------- Action (của job đang mở) ----------

  const woSuffix = (j) => (j.woNumber ? ` · WO ${j.woNumber}` : '')
  const actOpt = { reason: 'before-action', force: true }
  const actions = {
    add({ date, leadTime, content }) {
      const a = { id: newActionId(), date: date || todayIso(), person: who, content, leadTime: leadTime || '', done: false, doneDate: '' }
      patchJob(cur.id, { actions: [a, ...cur.actions], edits: pushEdit(cur.edits, who, 'thêm action') }, actOpt)
      notifyJob(cur, 'Pending Job · Action mới', `${who} thêm action${cur.woNumber ? ` · WO ${cur.woNumber}` : ':'} ${content.slice(0, 80)}`)
    },
    edit(aid, { content, date, leadTime }) {
      const list = cur.actions.map((x) => (x.id === aid ? { ...x, content, date: date || x.date, leadTime: leadTime || '' } : x))
      patchJob(cur.id, { actions: list, edits: pushEdit(cur.edits, who, 'sửa action') }, actOpt)
      notifyJob(cur, 'Pending Job · Sửa action', `${who} sửa action${woSuffix(cur)}`)
    },
    toggle(aid) {
      const willDone = !cur.actions.find((x) => x.id === aid)?.done
      const list = cur.actions.map((x) => (x.id === aid ? { ...x, done: willDone, doneDate: willDone ? todayIso() : '' } : x))
      patchJob(cur.id, { actions: list, edits: pushEdit(cur.edits, who, willDone ? 'done action' : 'bỏ done action') }, actOpt)
      notifyJob(cur, willDone ? 'Pending Job · Done action' : 'Pending Job · Bỏ done', `${who}${willDone ? ' đánh dấu done' : ' bỏ done'}${woSuffix(cur)}`)
    },
    remove(aid) {
      const a = cur.actions.find((x) => x.id === aid)
      if (!a || !window.confirm(t('Xóa action này? (vẫn xem lại được trong mục Action đã xóa)'))) return
      const rec = { ...a, deletedAt: new Date().toISOString(), deletedBy: who }
      patchJob(cur.id, { actions: cur.actions.filter((x) => x.id !== aid), history: [rec, ...cur.history], edits: pushEdit(cur.edits, who, 'xóa action') }, actOpt)
      notifyJob(cur, 'Pending Job · Xóa action', `${who} xóa action${woSuffix(cur)}`)
    },
  }

  // ---------- Import Excel (luôn gộp, không xóa WO đang có) ----------

  async function importExcel(file) {
    if (!file) return
    try {
      const wb = await readWorkbook(file)
      const name = wb.SheetNames[0]
      if (!name) return flash(t('File Excel trống'))
      const res = parseImport(sheetRows(wb.Sheets[name]), members)
      if (res.error) return flash(res.error)
      const ask = res.isReport
        ? `File CRM/Report: ${res.jobs.length} WO (VN-HCM / VN-HN).\nBỏ ${res.skipped} dòng ngoài HCM/HN.\n` +
          (res.hasHcmPi ? '' : 'Cảnh báo: file không có VN-HCM-PI.\n') +
          '\nImport luôn GỘP/CẬP NHẬT — không xóa WO trên web.\nOK = tiếp tục'
        : `Import ${res.jobs.length} WO.\nLuôn GỘP/CẬP NHẬT — không xóa data trên web.\nOK = tiếp tục`
      if (!window.confirm(ask)) return flash(t('Đã hủy import'))
      if (!(await backupFirst('pending-import')).ok) return flash(t('Không sao lưu được lên cloud nên đã dừng để an toàn. Kiểm tra mạng rồi thử lại.'))
      const { jobs, stats } = mergeImport(pj, res.jobs)
      const lastImport = {
        at: new Date().toISOString(), file: file.name || '', by: who, wo: res.jobs.length,
        added: stats.addedJobs, updated: stats.matchedJobs, completed: stats.completed, skipped: res.skipped,
      }
      commit({ jobs, lastImport }, { reason: 'before-import', force: true })
      notifyJob(null, 'Pending Job · Import Excel', lastImportLabel(lastImport) + (file.name ? ` · ${file.name}` : ''))
      flash('Đã ' + lastImportLabel(lastImport))
    } catch (err) {
      flash(t('Lỗi Excel: ') + (err?.message || err))
    }
  }

  // ---------- Xóa toàn bộ / khôi phục ----------

  async function clearAll() {
    if (!pj.jobs.length) return flash(t('Không có data để xóa'))
    if (!window.confirm(t('Xóa toàn bộ Pending Job?\nApp sẽ lưu điểm khôi phục trước khi xóa.'))) return
    if (!(await backupFirst('pending-clear')).ok) return flash(t('Không sao lưu được lên cloud nên đã dừng để an toàn. Kiểm tra mạng rồi thử lại.'))
    commit({ jobs: [] }, { reason: 'before-clear', force: true })
    setSel('')
    notifyJob(null, 'Pending Job · Xóa data', `${who} đã xóa toàn bộ Pending Job`)
    flash(t('Đã xóa toàn bộ · có thể khôi phục lại bằng nút Khôi phục'))
  }

  const allPoints = () => mergePoints(cloudPoints, loadLocalPoints())

  function restore(p, auto) {
    commit({ jobs: p.jobs }, { reason: auto ? 'before-auto-restore' : 'before-restore', force: true })
    setSel('')
    setFilters(emptyFilters())
    setRpList(null)
    if (!auto) notifyJob(null, 'Pending Job · Restore', `${who} khôi phục ${p.n} WO (${rpLabel(p.reason)})`)
    flash(`Đã khôi phục ${p.n} WO · ${t(rpLabel(p.reason))}`)
  }

  function pickPoint(p) {
    const ok = window.confirm(`${t('Khôi phục')} ${p.n} WO?\n${fmtStamp(p.at)}\n${t(rpLabel(p.reason))}\n\n${t('Dữ liệu hiện tại sẽ được lưu thành điểm khôi phục.')}`)
    if (ok) restore(p, false)
  }

  // Admin: có điểm khôi phục nhiều hơn dữ liệu hiện tại quá 2 WO → hỏi khôi phục (mỗi phiên hỏi 1 lần)
  useEffect(() => {
    if (!isAdmin || askedRestore.current || !ready('pending_jobs', 'pending_jobs_rp')) return
    const timer = setTimeout(() => {
      const best = allPoints()[0]
      const curN = pj.jobs.length
      if (!best || best.n <= curN + 2) return
      askedRestore.current = true
      const key = `v2_pj_rp_ask:${best.at}:${best.n}`
      try {
        if (sessionStorage.getItem(key) === '1') return
        sessionStorage.setItem(key, '1')
      } catch {}
      const ok = window.confirm(
        `Phát hiện bản lưu Pending Job lớn hơn dữ liệu hiện tại:\n${best.n} WO (${fmtStamp(best.at)} · ${rpLabel(best.reason)})\n` +
          `Hiện chỉ còn ${curN} WO.\n\nOK = khôi phục ngay\nCancel = giữ nguyên (không hỏi lại phiên này; dùng nút Khôi phục nếu cần)`,
      )
      if (ok) restore(best, true)
    }, 800)
    return () => clearTimeout(timer)
  }, [isAdmin, pj.jobs.length, cloudPoints, loaded]) // eslint-disable-line react-hooks/exhaustive-deps

  // Quét action quá hạn → thông báo (như bản cũ: chạy khi tab đang mở, tối đa 1 lần / 20 giây).
  // Chờ tải xong notifications để không ghi đè thông báo đang có trên cloud.
  useEffect(() => {
    if (!ready('pending_jobs', 'notifications', 'app_users') || Date.now() - lastScanAt < 20000) return
    lastScanAt = Date.now()
    const scan = (cur) => scanOverdue(pj.jobs, normNotifications(cur).items, users.list, (u) => userCanAccess(u, 'pending', profiles))
    if (scan(data.notifications)) save('notifications', (prev) => {
      const items = scan(prev)
      return items ? { items } : prev
    })
  }, [pj, loaded]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- Bộ lọc mặc định + mở sẵn job từ thông báo ----------

  // Lần đầu có dữ liệu: lọc sẵn Status = Job Incomplete và territory nhóm PI (trừ khi đang mở job từ thông báo)
  useEffect(() => {
    if (seeded || !pj.jobs.length) return
    if (!(focus?.jobId || focus?.wo)) setFilters((f) => ({ ...f, woStatus: incompleteStatuses(pj.jobs), territory: PI_TERRITORIES.slice() }))
    setSeeded(true)
  }, [pj.jobs, seeded, focus])

  useEffect(() => {
    if (!(focus?.jobId || focus?.wo) || focusDone.current === focus) return
    const hit = findFocusJob(pj.jobs, focus)
    if (!hit) return // dữ liệu chưa tải xong → thử lại khi jobs thay đổi
    focusDone.current = focus
    setSel(hit.id)
    setQ('')
    setFilters(emptyFilters())
    setFlashId(hit.id)
    setTimeout(() => document.querySelector(`[data-pj-id="${hit.id}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 100)
    setTimeout(() => setFlashId(''), 2500)
  }, [focus, pj.jobs])

  // ---------- Hiển thị ----------

  const list = visibleJobs(pj.jobs, filters, q)
  const incSts = incompleteStatuses(pj.jobs)
  const onlyInc = sameSet(filters.woStatus, incSts)
  const onlyPi = sameSet(filters.territory.map((x) => String(x).toUpperCase()), PI_TERRITORIES)
  const toggle = (field, on, values) => setFilters((f) => ({ ...f, [field]: on ? [] : values.slice() }))
  const quick = (on, color) => cx('h-7 px-2.5 text-xs rounded-lg border font-semibold', on ? color : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50')

  return (
    <div className="flex flex-col gap-3 h-full min-h-0">
      <ViewOnlyNote show={!canEdit} />
      <Card bodyClass="p-3 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input className="h-8 pl-8 text-xs" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Tìm WO / ship to / territory…')} />
          </div>
          <button type="button" className={quick(onlyInc, 'bg-amber-100 border-amber-400 text-amber-900')} onClick={() => toggle('woStatus', onlyInc, incSts)} title={t('Lọc Status = Job Incomplete')}>
            {onlyInc ? t('Mọi status') : 'Incomplete'}
          </button>
          <button type="button" className={quick(onlyPi, 'bg-indigo-100 border-indigo-400 text-indigo-900')} onClick={() => toggle('territory', onlyPi, PI_TERRITORIES)} title={PI_TERRITORIES.join(' · ')}>
            {onlyPi ? t('Mọi team') : 'PI Only'}
          </button>
          <Button size="sm" variant="ghost" icon={FilterX} onClick={() => setFilters(emptyFilters())}>{t('Bỏ lọc')}</Button>
          <ColumnMenu colVis={colVis} setColVis={setColVis} />
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            {canEdit && (
              <Button size="sm" variant="primary" icon={Plus} onClick={() => setForm({ isNew: true, job: normJob({ startDate: todayIso(), ftHost: members[0] || '' }) })}>
                {t('Thêm job')}
              </Button>
            )}
            {canEdit && (
              <label className="h-7 px-2 text-xs gap-1 inline-flex items-center rounded-lg border font-medium bg-white text-indigo-700 border-indigo-300 hover:bg-indigo-50 cursor-pointer">
                <FileSpreadsheet size={13} /> {t('Import Excel')}
                <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => { importExcel(e.target.files?.[0]); e.target.value = '' }} />
              </label>
            )}
            {canEdit && (
              <Button size="sm" icon={History} onClick={() => setRpList(allPoints())} title={t('Chọn điểm khôi phục để đưa Pending Job về trước đó')}>
                {t('Khôi phục')}
              </Button>
            )}
            {isAdmin && <Button size="sm" variant="danger" icon={Trash2} onClick={clearAll}>{t('Xóa data')}</Button>}
          </div>
        </div>
        <div className="text-xs">
          {pj.lastImport?.at ? (
            <span className="text-emerald-700 font-medium" title={[pj.lastImport.file, pj.lastImport.by].filter(Boolean).join(' · ')}>{lastImportLabel(pj.lastImport)}</span>
          ) : (
            canEdit && <span className="text-slate-400">{t('Chưa import Excel')} · {t('Report CRM: SAP ID · Account · Notes')}</span>
          )}
        </div>
        <FlashText msg={msg} />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0">
        {/* Điện thoại: chọn job thì ẩn danh sách, hiện chi tiết (có nút quay lại) */}
        <Card
          className={cx('lg:col-span-7 min-h-0 flex flex-col', sel && 'hidden lg:flex')}
          bodyClass="p-0 flex-1 min-h-0 max-h-[70vh] lg:max-h-[calc(100vh-260px)]"
          title={`${list.length} / ${pj.jobs.length} job`}
          icon={ClipboardList}
        >
          <JobTable jobs={list} allJobs={pj.jobs} filters={filters} setFilters={setFilters} colVis={colVis} sel={sel} onSelect={setSel} flashId={flashId} />
        </Card>
        <Card className={cx('lg:col-span-5 min-h-0', !sel && 'hidden lg:block')} bodyClass="p-4 overflow-auto lg:max-h-[calc(100vh-260px)]">
          {cur ? (
            <JobDetail
              job={cur}
              who={who}
              canEdit={canEdit}
              isAdmin={isAdmin}
              onBack={() => setSel('')}
              onEditInfo={() => setForm({ isNew: false, job: cur })}
              onDelete={() => deleteJob(cur)}
              actions={actions}
            />
          ) : (
            <div className="text-sm text-slate-400 text-center py-10">{t('Chọn một pending job, hoặc import Excel')}</div>
          )}
        </Card>
      </div>

      {form && <JobForm job={form.job} isNew={form.isNew} jobs={pj.jobs} members={members} onSave={saveForm} onClose={() => setForm(null)} />}
      {rpList && <RestoreModal points={rpList} onPick={pickPoint} onClose={() => setRpList(null)} />}
    </div>
  )
}
