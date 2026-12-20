// Mục "Mục thái độ" (chỉ admin): đổi nhóm / tên / mô tả của các mục chấm thái độ.
// Mục cố định theo id (bản cũ không cho thêm / xóa); từ 20/12 admin thêm được tiêu chí Kỷ luật mới trong Chấm nhanh. Lưu vào cfg.attItems.
// Ghi chú: bản cũ có hàm lưu (saveAtt) nhưng không có giao diện — v2 thêm giao diện cho hàm đó.
import { useEffect, useState } from 'react'
import { HeartHandshake, Save } from 'lucide-react'
import { useData } from '../../data/DataContext.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { Card, Input, Select, Button, useFlash, FlashText } from '../../ui/ui.jsx'
import { ATT_GROUPS, normAttItems } from '../../data/normalize.js'
import { setAttField } from '../../lib/settings.js'

export default function AttItems() {
  const t = useT()
  const { data, save } = useData()
  const { cfg } = data
  const [draft, setDraft] = useState(cfg.attItems)
  const [msg, flash] = useFlash()
  useEffect(() => setDraft(cfg.attItems), [cfg.attItems])
  const dirty = JSON.stringify(draft) !== JSON.stringify(cfg.attItems)
  const set = (id, field) => (e) => setDraft(setAttField(draft, id, field, e.target.value))

  const submit = async () => {
    await save('cfg', { ...cfg, attItems: normAttItems(draft) }) // tên trống → về tên mặc định
    flash(t('Đã lưu mục thái độ'))
  }

  return (
    <Card
      title={t('Mục chấm thái độ')}
      icon={HeartHandshake}
      actions={
        <Button variant="primary" size="sm" icon={Save} disabled={!dirty} onClick={submit}>
          {t('Lưu')}
        </Button>
      }
    >
      <p className="text-xs text-slate-500 mb-3">{t('Đổi nhóm, tên hiển thị và mô tả. Mã mục giữ nguyên để điểm cũ không bị lệch.')}</p>
      <div className="space-y-2">
        {draft.map((a) => (
          <div key={a.id} className="grid grid-cols-1 sm:grid-cols-[9rem_1fr_2fr] gap-2 items-start border border-slate-200 rounded-lg p-2">
            <Select value={a.group} onChange={set(a.id, 'group')} options={ATT_GROUPS.map((g) => ({ value: g.id, label: t(g.label) }))} />
            <Input value={a.label} onChange={set(a.id, 'label')} placeholder={a.id} />
            <Input value={a.desc || ''} onChange={set(a.id, 'desc')} placeholder={t('Mô tả')} />
          </div>
        ))}
      </div>
      {dirty && <p className="text-xs text-amber-700 mt-2">{t('Có thay đổi chưa lưu.')}</p>}
      <FlashText msg={msg} />
    </Card>
  )
}
