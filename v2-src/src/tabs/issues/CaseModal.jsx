// Form tạo / sửa case: tiêu đề, loại, trạng thái, link case, danh sách thiết bị.
import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Modal, Button, Field, Input, Select, IconButton } from '../../ui/ui.jsx'
import { newIssueId } from '../../lib/issues.js'
import { useT } from '../../i18n/i18n.jsx'

const STATUSES = ['Pending', 'Fixed']

/** draft = { title, case_type, status, case_link, devices[] }; onSave(draft) */
export default function CaseModal({ isNew, initial, caseTypes, onSave, onClose }) {
  const t = useT()
  const [d, setD] = useState(initial)
  const set = (k, v) => setD((x) => ({ ...x, [k]: v }))
  const setDev = (i, k, v) => set('devices', d.devices.map((dv, j) => (j === i ? { ...dv, [k]: v } : dv)))
  const addDev = () => set('devices', [...d.devices, { device_id: newIssueId(), device: 'N/A', serial: 'N/A', status: 'Pending' }])

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? t('Case mới') : t('Sửa case')}
      width="max-w-2xl"
      footer={
        <>
          <Button onClick={onClose}>{t('Hủy')}</Button>
          <Button variant="primary" onClick={() => onSave(d)}>
            {isNew ? t('Tạo case') : t('Lưu')}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label={t('Tiêu đề')}>
          <Input autoFocus value={d.title} onChange={(e) => set('title', e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('Loại case')}>
            <Select value={d.case_type} onChange={(e) => set('case_type', e.target.value)} options={caseTypes.includes(d.case_type) ? caseTypes : [d.case_type, ...caseTypes]} />
          </Field>
          <Field label={t('Trạng thái')}>
            <Select value={d.status} onChange={(e) => set('status', e.target.value)} options={STATUSES} />
          </Field>
        </div>
        <Field label={t('Link Case (Drive / SharePoint / folder)')} hint={t('Dán link thư mục chứa ảnh / file của case')}>
          <Input placeholder="https://…" value={d.case_link} onChange={(e) => set('case_link', e.target.value)} />
        </Field>
        <div>
          <div className="flex items-center mb-1.5">
            <span className="text-xs font-medium text-slate-600">{t('Thiết bị')}</span>
            <Button size="sm" variant="ghost" icon={Plus} className="ml-auto" onClick={addDev}>
              {t('Thiết bị')}
            </Button>
          </div>
          {!d.devices.length && <div className="text-xs text-slate-400">{t('Chưa có thiết bị')}</div>}
          <div className="space-y-1.5">
            {d.devices.map((dv, i) => (
              <div key={dv.device_id || i} className="flex gap-1.5 items-center">
                <Input className="h-8 flex-1" placeholder={t('Thiết bị')} value={dv.device} onChange={(e) => setDev(i, 'device', e.target.value)} />
                <Input className="h-8 flex-1" placeholder="Serial" value={dv.serial} onChange={(e) => setDev(i, 'serial', e.target.value)} />
                <Select className="h-8 w-28" value={dv.status} onChange={(e) => setDev(i, 'status', e.target.value)} options={STATUSES} />
                <IconButton icon={Trash2} title={t('Xóa')} className="hover:text-red-600" onClick={() => set('devices', d.devices.filter((_, j) => j !== i))} />
              </div>
            ))}
          </div>
          {d.devices.length > 0 && <p className="text-[11px] text-slate-400 mt-1">{t('Mọi thiết bị Fixed thì case tự chuyển Fixed.')}</p>}
        </div>
      </div>
    </Modal>
  )
}
