// Form thêm / sửa activity. Ảnh: chọn từ máy hoặc dán (Ctrl+V) vào ô nội dung; ảnh được thu nhỏ
// (rộng tối đa 1280px, JPEG 72%) rồi lưu thẳng vào dữ liệu dạng data URL — giống bản cũ.
import { useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { Modal, Button, Field, Input, TextArea, Select } from '../../ui/ui.jsx'
import { actImages, donePatch } from '../../lib/issues.js'
import { useT } from '../../i18n/i18n.jsx'

function readImage(file, cb) {
  if (!file || !String(file.type || '').startsWith('image/')) return
  const fr = new FileReader()
  fr.onload = () => {
    const im = new Image()
    im.onload = () => {
      let w = im.width
      let h = im.height
      if (w > 1280) {
        h = Math.round((h * 1280) / w)
        w = 1280
      }
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      c.getContext('2d').drawImage(im, 0, 0, w, h)
      cb(c.toDataURL('image/jpeg', 0.72))
    }
    im.onerror = () => cb(fr.result)
    im.src = fr.result
  }
  fr.readAsDataURL(file)
}

export default function ActivityModal({ isNew, initial, activityTypes, members, onSave, onClose }) {
  const t = useT()
  const [d, setD] = useState(() => ({ ...initial, images: actImages(initial) }))
  const set = (k, v) => setD((x) => ({ ...x, [k]: v }))
  const addImg = (file) => readImage(file, (url) => setD((x) => ({ ...x, images: [...actImages(x), url] })))
  const removeImg = (src, i) =>
    setD((x) => ({ ...x, images: actImages(x).filter((_, j) => j !== i), image_url: x.image_url === src ? '' : x.image_url }))
  const onPaste = (e) => {
    const items = (e.clipboardData && e.clipboardData.items) || []
    for (const it of items) {
      if (String(it.type || '').startsWith('image')) {
        e.preventDefault()
        addImg(it.getAsFile())
        return
      }
    }
  }
  const picOpts = ['', ...(d.pic && !members.includes(d.pic) ? [d.pic] : []), ...members].map((m) => ({ value: m, label: m || '—' }))
  const typeOpts = activityTypes.includes(d.activity_type) ? activityTypes : [d.activity_type, ...activityTypes]

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? t('Activity mới') : t('Sửa activity')}
      width="max-w-2xl"
      footer={
        <>
          <Button onClick={onClose}>{t('Hủy')}</Button>
          <Button variant="primary" onClick={() => onSave({ ...d, images: actImages(d) })}>
            {isNew ? t('Thêm') : t('Lưu')}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Field label={t('Ngày')}>
            <Input type="date" value={d.date || ''} onChange={(e) => set('date', e.target.value)} />
          </Field>
          <Field label={t('Loại')}>
            <Select value={d.activity_type || 'Other'} onChange={(e) => set('activity_type', e.target.value)} options={typeOpts} />
          </Field>
          <Field label="PIC">
            <Select value={d.pic || ''} onChange={(e) => set('pic', e.target.value)} options={picOpts} />
          </Field>
          <Field label="WO">
            <Input value={d.wo_number || ''} onChange={(e) => set('wo_number', e.target.value)} />
          </Field>
          <Field label={t('Hạn (lead-time)')}>
            <Input type="date" value={d.lead_time || ''} onChange={(e) => set('lead_time', e.target.value)} />
          </Field>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700 self-end h-9">
            <input type="checkbox" checked={!!d.task_done} onChange={(e) => setD((x) => ({ ...x, ...donePatch(x, e.target.checked) }))} />
            {t('Đã xong')}
          </label>
        </div>
        <Field label={t('Nội dung')} hint={t('Có thể dán ảnh trực tiếp (Ctrl+V)')}>
          <TextArea rows={3} value={d.activity || ''} onChange={(e) => set('activity', e.target.value)} onPaste={onPaste} />
        </Field>
        <Field label={t('Kết quả')}>
          <Input value={d.result || ''} onChange={(e) => set('result', e.target.value)} />
        </Field>
        <div>
          <label className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 cursor-pointer hover:bg-slate-50">
            <ImagePlus size={14} />
            {t('Chèn hình từ máy')}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                addImg(e.target.files && e.target.files[0])
                e.target.value = ''
              }}
            />
          </label>
          <div className="flex flex-wrap gap-2 mt-2">
            {actImages(d).map((src, i) => (
              <div key={i} className="relative">
                <img src={src} alt="" className="max-h-24 rounded border" />
                <button type="button" title={t('Xóa')} className="absolute top-0.5 right-0.5 bg-white/90 rounded text-red-600 p-0.5" onClick={() => removeImg(src, i)}>
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  )
}
