// Form tạo đợt chấm mới: ngày, nhãn, người được chấm, file Excel (tùy chọn). Không chọn chu kỳ PDCA.
// Không gắn file → đợt mới điền sẵn điểm hiện tại của từng người (đợt chấm mới nhất). Có file → lấy điểm trong file.
import { useState } from 'react'
import { Paperclip, X } from 'lucide-react'
import { Modal, Button, Field, Input, cx } from '../../ui/ui.jsx'
import { today } from '../../data/ids.js'
import { useT } from '../../i18n/i18n.jsx'

export default function NewSessionModal({ open, onClose, members, onCreate, busy }) {
  const t = useT()
  const [form, setForm] = useState({ date: today(), label: '' })
  const [picked, setPicked] = useState([])
  const [file, setFile] = useState(null)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const toggle = (m) => setPicked((p) => (p.includes(m) ? p.filter((x) => x !== m) : [...p, m]))
  const all = picked.length === members.length

  const submit = async () => {
    const ok = await onCreate({ form, picked, file })
    if (ok) {
      setForm({ date: today(), label: '' })
      setPicked([])
      setFile(null)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('Tạo đợt chấm mới')}
      footer={
        <>
          <Button onClick={onClose}>{t('Hủy')}</Button>
          <Button variant="primary" disabled={!form.date || busy} onClick={submit}>
            {busy ? t('Đang nhập...') : t('Tạo đợt')}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('Ngày')}>
          <Input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
        </Field>
        <Field label={t('Nhãn')} hint={t('Để trống sẽ đặt theo ngày')}>
          <Input value={form.label} placeholder="David Review" onChange={(e) => set('label', e.target.value)} />
        </Field>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-medium text-slate-600">{t('Người được chấm')}</span>
          <button type="button" className="text-xs text-brand-600 hover:underline" onClick={() => setPicked(all ? [] : [...members])}>
            {all ? t('Bỏ chọn tất cả') : t('Chọn tất cả')}
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {members.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => toggle(m)}
              className={cx(
                'px-3 py-1.5 text-sm rounded-lg border font-medium',
                picked.includes(m) ? 'bg-brand-600 text-white border-brand-600' : 'text-slate-600 border-slate-300 hover:border-brand-400',
              )}
            >
              {m}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-400 mt-1">{t('Không chọn ai = cả đội.')}</p>
      </div>

      <div className="mt-4">
        <span className="block text-xs font-medium text-slate-600 mb-1">{t('File Excel điểm (tùy chọn)')}</span>
        <div className="flex items-center gap-2 flex-wrap">
          <label
            className={cx(
              'inline-flex items-center gap-1.5 px-3 h-9 text-xs font-medium rounded-lg border cursor-pointer max-w-full',
              file ? 'border-emerald-400 bg-emerald-50 text-emerald-700' : 'border-dashed border-slate-300 text-slate-500 hover:border-brand-400',
            )}
          >
            <Paperclip size={14} className="shrink-0" />
            <span className="truncate">{file ? file.name : t('Chọn file .xlsx')}</span>
            <input
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                setFile(e.target.files[0] || null)
                e.target.value = ''
              }}
            />
          </label>
          {file && <Button size="sm" variant="ghost" icon={X} onClick={() => setFile(null)}>{t('Bỏ file')}</Button>}
        </div>
        <p className="text-[11px] text-slate-400 mt-1">
          {file
            ? t('Điểm và danh sách người lấy theo file. Skill / người mới trong file được thêm vào cấu hình.')
            : t('Không gắn file: ô điểm điền sẵn điểm hiện tại của từng người, chỉ cần sửa ô có thay đổi.')}
        </p>
      </div>
    </Modal>
  )
}
