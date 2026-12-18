// Form thêm / sửa thông tin một Pending Job (trong Modal). Các ô chọn lấy giá trị đã có trong dữ liệu.
import { useState } from 'react'
import { Modal, Field, Input, TextArea, Select, Button } from '../../ui/ui.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { fieldOptions, splitSerials } from '../../lib/pendingJobs.js'

export default function JobForm({ job, isNew, jobs, members, onSave, onClose }) {
  const t = useT()
  const [d, setD] = useState({ ...job, serialsText: (job.serials || []).join(', ') })
  const set = (k) => (e) => setD((x) => ({ ...x, [k]: e.target.value }))
  // Ô chọn: giá trị có sẵn + trống
  const opts = (field) => [{ value: '', label: '—' }, ...fieldOptions(jobs, field, d[field])]
  const memberOpts = (cur) => [{ value: '', label: '—' }, ...(cur && !members.includes(cur) ? [cur] : []), ...members]
  const save = () => {
    const { serialsText, ...rest } = d
    onSave({ ...rest, serials: splitSerials(serialsText) })
  }
  return (
    <Modal
      open
      onClose={onClose}
      width="max-w-2xl"
      title={isNew ? t('Thêm pending job') : t('Sửa thông tin job')}
      footer={
        <>
          <Button onClick={onClose}>{t('Hủy')}</Button>
          <Button variant="primary" onClick={save}>{isNew ? t('Thêm job') : t('Lưu')}</Button>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="WO Number"><Input value={d.woNumber} onChange={set('woNumber')} autoFocus /></Field>
        <Field label="STT"><Input value={d.stt} onChange={set('stt')} /></Field>
        <Field label="WO Status"><Select value={d.woStatus} onChange={set('woStatus')} options={opts('woStatus')} /></Field>
        <Field label="WO Type"><Select value={d.woType} onChange={set('woType')} options={opts('woType')} /></Field>
        <Field label="Ship to"><Input value={d.shipTo} onChange={set('shipTo')} /></Field>
        <Field label="Territory"><Select value={d.territory} onChange={set('territory')} options={opts('territory')} /></Field>
        <Field label="City"><Input value={d.city} onChange={set('city')} /></Field>
        <Field label="Model"><Input value={d.model} onChange={set('model')} /></Field>
        <Field label="FT host"><Select value={d.ftHost} onChange={set('ftHost')} options={memberOpts(d.ftHost)} /></Field>
        <Field label="FT Support"><Select value={d.ftSupport} onChange={set('ftSupport')} options={memberOpts(d.ftSupport)} /></Field>
        <Field label="Start date"><Input type="date" value={d.startDate} onChange={set('startDate')} /></Field>
        <Field label="Serial number" hint={t('cách nhau bởi dấu ,')}><Input value={d.serialsText} onChange={set('serialsText')} /></Field>
        <Field label="Job Description" className="sm:col-span-2"><TextArea rows={3} value={d.jobDescription} onChange={set('jobDescription')} /></Field>
      </div>
    </Modal>
  )
}
