// Tab Job Note: sổ ghi chú kinh nghiệm theo job (SBU, loại job, lưu ý, remark…). Tìm kiếm + lọc theo cột dropdown.
// Dữ liệu: mục `jobnotes` (mảng {id:'jn_…', [colId]: giá trị}). Cột lấy từ cấu hình cột (src/lib/jobNote.js),
// lưu theo trình duyệt ở localStorage 'v2_jn_cfg'; chỉ admin sửa cấu hình (nút "Cấu hình cột", bản cũ nằm ở Cài đặt).
// Quyền: khóa 'jobnote' (can('jobnote')). Không có quyền → chỉ xem.
import { useRef, useState } from 'react'
import { NotebookPen, Plus, Search, Pencil, Trash2, Settings2, RefreshCw, RotateCcw, X } from 'lucide-react'
import { Card, Button, IconButton, Modal, Field, Input, TextArea, Select, Badge, Empty, ViewOnlyNote, cx } from '../ui/ui.jsx'
import { useData } from '../data/DataContext.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { useNotify } from '../lib/notify.js'
import { useTeam } from '../lib/team.js'
import { useT } from '../i18n/i18n.jsx'
import {
  DEFAULT_CFG, COL_TYPES, loadCfg, storeCfg, setColField, addOption, removeOption, syncSbu, blankNote, filterNotes,
} from '../lib/jobNote.js'

const TYPE_LABEL = { text: 'Text (1 dòng)', textarea: 'Textarea (nhiều dòng)', dropdown: 'Dropdown', date: 'Date' }
const COL_WIDTH = { date: 'w-28', dropdown: 'w-36' }

function CellValue({ col, val }) {
  if (!val) return <span className="text-slate-300 text-xs">—</span>
  if (col.type === 'dropdown') return <Badge color="#1d4ed8">{val}</Badge>
  if (col.type === 'textarea') return <span className="text-sm text-slate-700 whitespace-pre-wrap break-words">{val}</span>
  return <span className="text-sm text-slate-800 break-words">{val}</span>
}

export default function JobNote() {
  const t = useT()
  const { data, save } = useData()
  const { can, isAdmin, who } = useAuth()
  const { notify } = useNotify()
  const canEdit = can('jobnote')
  const notes = data.jobnotes

  const [cfg, setCfgState] = useState(loadCfg)
  const cols = cfg.columns
  const setCfg = (c) => {
    setCfgState(c)
    storeCfg(c)
  }
  const [q, setQ] = useState('')
  const [filterColId, setFilterColId] = useState('')
  const [filterVal, setFilterVal] = useState('all')
  const [edit, setEdit] = useState(null) // { id: null (thêm mới) | id, values }
  const [showCfg, setShowCfg] = useState(false)

  // Thông báo "Job Note cập nhật" gom lại sau 1,8 giây (như bản cũ)
  const notifyRef = useRef(notify)
  notifyRef.current = notify
  const timer = useRef(null)
  function saveNotes(next) {
    if (!canEdit) return
    save('jobnotes', next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => notifyRef.current('jobnote', 'jobnote', 'Job Note cập nhật', who + ' đã cập nhật mục Job Note'), 1800)
  }

  function saveEdit() {
    if (!edit) return
    if (edit.id) saveNotes(notes.map((n) => (n.id === edit.id ? { ...n, ...edit.values } : n)))
    else saveNotes([{ id: 'jn_' + Date.now(), ...edit.values }, ...notes])
    setEdit(null)
  }
  function del(id) {
    if (window.confirm(t('Xóa dòng này?'))) saveNotes(notes.filter((n) => n.id !== id))
  }

  const ddCols = cols.filter((c) => c.type === 'dropdown')
  const filterCol = ddCols.find((c) => c.id === filterColId) || ddCols[0]
  const shown = filterNotes(notes, cols, q, filterCol, filterVal)
  const actions = (n) =>
    canEdit && (
      <>
        <IconButton icon={Pencil} title={t('Sửa')} className="hover:text-brand-600" onClick={() => setEdit({ id: n.id, values: { ...n } })} />
        <IconButton icon={Trash2} title={t('Xóa')} className="hover:text-red-600" onClick={() => del(n.id)} />
      </>
    )

  return (
    <div className="space-y-3">
      <ViewOnlyNote show={!canEdit} />

      {/* Thanh công cụ */}
      <Card bodyClass="p-3">
        <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <Button variant="primary" icon={Plus} onClick={() => setEdit({ id: null, values: blankNote(cols) })}>
              {t('Thêm ghi chú')}
            </Button>
          )}
          <div className="relative flex-1 min-w-[10rem] max-w-xs">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="w-full h-9 pl-8 pr-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-200"
              placeholder={t('Tìm kiếm…')}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <span className="text-xs text-slate-500 ml-auto">
            {shown.length}/{notes.length}
          </span>
          {isAdmin && (
            <Button icon={Settings2} onClick={() => setShowCfg(true)}>
              {t('Cấu hình cột')}
            </Button>
          )}
        </div>
        {filterCol && (
          <div className="flex items-center gap-2 flex-wrap mt-3 pt-3 border-t border-slate-100">
            {ddCols.length > 1 && (
              <Select
                className="w-40"
                value={filterCol.id}
                onChange={(e) => {
                  setFilterColId(e.target.value)
                  setFilterVal('all')
                }}
                options={ddCols.map((c) => ({ value: c.id, label: c.label }))}
              />
            )}
            {['all', ...(filterCol.options || [])].map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => setFilterVal(o)}
                className={cx(
                  'px-2.5 py-1 text-xs rounded-full border transition',
                  filterVal === o ? 'bg-brand-600 text-white border-brand-600' : 'text-slate-600 border-slate-200 hover:border-brand-300',
                )}
              >
                {o === 'all' ? t('Tất cả') : o}
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Danh sách */}
      {!shown.length ? (
        <Card>
          <Empty icon={NotebookPen}>{notes.length ? t('Không tìm thấy kết quả.') : t('Chưa có ghi chú. Bấm Thêm ghi chú.')}</Empty>
        </Card>
      ) : (
        <>
          {/* Máy tính: bảng */}
          <div className="hidden md:block bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {cols.map((c) => (
                    <th key={c.id} className={cx('px-3 py-2.5 text-xs font-semibold text-slate-500', COL_WIDTH[c.type])}>
                      {c.label}
                    </th>
                  ))}
                  {canEdit && <th className="w-20" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shown.map((n) => (
                  <tr key={n.id} className="align-top hover:bg-slate-50">
                    {cols.map((c) => (
                      <td key={c.id} className="px-3 py-2.5">
                        <CellValue col={c} val={n[c.id]} />
                      </td>
                    ))}
                    {canEdit && <td className="px-2 py-2 whitespace-nowrap text-right">{actions(n)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Điện thoại: thẻ */}
          <div className="md:hidden space-y-2">
            {shown.map((n) => (
              <div key={n.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-3">
                <div className="flex items-start gap-2">
                  <div className="flex flex-wrap gap-1 flex-1">
                    {ddCols.map((c) => n[c.id] && <Badge key={c.id} color="#1d4ed8">{n[c.id]}</Badge>)}
                  </div>
                  <div className="shrink-0 -mr-1 -mt-1">{actions(n)}</div>
                </div>
                {cols
                  .filter((c) => c.type !== 'dropdown' && n[c.id])
                  .map((c) => (
                    <div key={c.id} className="mt-2">
                      <div className="text-[11px] font-medium text-slate-400">{c.label}</div>
                      <CellValue col={c} val={n[c.id]} />
                    </div>
                  ))}
              </div>
            ))}
          </div>
        </>
      )}

      {/* Thêm / sửa ghi chú */}
      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? t('Sửa ghi chú') : t('Thêm ghi chú')}
        footer={
          <>
            <Button onClick={() => setEdit(null)}>{t('Hủy')}</Button>
            <Button variant="primary" onClick={saveEdit}>
              {t('Lưu')}
            </Button>
          </>
        }
      >
        {edit && (
          <div className="space-y-3" onKeyDown={(e) => e.key === 'Enter' && e.ctrlKey && saveEdit()}>
            {cols.map((c) => {
              const val = edit.values[c.id] || ''
              const set = (v) => setEdit((s) => ({ ...s, values: { ...s.values, [c.id]: v } }))
              return (
                <Field key={c.id} label={c.label}>
                  {c.type === 'date' ? (
                    <Input type="date" value={val} onChange={(e) => set(e.target.value)} />
                  ) : c.type === 'dropdown' ? (
                    <Select value={val} onChange={(e) => set(e.target.value)} options={[{ value: '', label: '—' }, ...(c.options || [])]} />
                  ) : c.type === 'textarea' ? (
                    <TextArea rows={4} value={val} placeholder={c.label + '…'} onChange={(e) => set(e.target.value)} />
                  ) : (
                    <Input value={val} placeholder={c.label + '…'} onChange={(e) => set(e.target.value)} />
                  )}
                </Field>
              )
            })}
            <p className="text-[11px] text-slate-400">{t('Ctrl+Enter để lưu')}</p>
          </div>
        )}
      </Modal>

      <ColumnConfig open={showCfg} onClose={() => setShowCfg(false)} cfg={cfg} setCfg={setCfg} t={t} />
    </div>
  )
}

/** Cấu hình cột (admin): đổi tên, kiểu nhập, danh sách option. Lưu ngay vào trình duyệt này. */
function ColumnConfig({ open, onClose, cfg, setCfg, t }) {
  const { sbus } = useTeam()
  const [draft, setDraft] = useState({}) // option đang gõ theo từng cột
  function addOpt(id) {
    setCfg(addOption(cfg, id, draft[id]))
    setDraft((d) => ({ ...d, [id]: '' }))
  }
  return (
    <Modal open={open} onClose={onClose} title={t('Job Note — Cấu hình cột')} width="max-w-2xl"
      footer={
        <>
          <Button icon={RefreshCw} onClick={() => setCfg(syncSbu(cfg, sbus))}>{t('Lấy SBU từ Skills')}</Button>
          <Button icon={RotateCcw} onClick={() => window.confirm(t('Reset về mặc định?')) && setCfg(DEFAULT_CFG)}>Reset</Button>
          <Button variant="primary" onClick={onClose}>{t('Xong')}</Button>
        </>
      }
    >
      <p className="text-xs text-slate-500 mb-3">{t('Đổi tên, kiểu nhập và danh sách option cho từng cột. Cài đặt lưu trên trình duyệt này.')}</p>
      <div className="space-y-3">
        {cfg.columns.map((c) => (
          <div key={c.id} className="border border-slate-200 rounded-xl p-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('Tên cột')}>
                <Input value={c.label} onChange={(e) => setCfg(setColField(cfg, c.id, 'label', e.target.value))} />
              </Field>
              <Field label={t('Kiểu nhập')}>
                <Select value={c.type} onChange={(e) => setCfg(setColField(cfg, c.id, 'type', e.target.value))}
                  options={COL_TYPES.map((v) => ({ value: v, label: t(TYPE_LABEL[v]) }))} />
              </Field>
            </div>
            {c.type === 'dropdown' && (
              <div className="mt-3">
                <div className="text-xs text-slate-500 mb-1.5">Options:</div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {(c.options || []).map((o) => (
                    <span key={o} className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 bg-slate-100 rounded-full text-xs text-slate-700">
                      {o}
                      <button type="button" className="text-slate-400 hover:text-red-500" title={t('Xóa')} onClick={() => setCfg(removeOption(cfg, c.id, o))}>
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input className="max-w-xs" placeholder={t('Thêm option…')} value={draft[c.id] || ''}
                    onChange={(e) => setDraft((d) => ({ ...d, [c.id]: e.target.value }))}
                    onKeyDown={(e) => e.key === 'Enter' && addOpt(c.id)} />
                  <Button icon={Plus} onClick={() => addOpt(c.id)}>{t('Thêm')}</Button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </Modal>
  )
}
