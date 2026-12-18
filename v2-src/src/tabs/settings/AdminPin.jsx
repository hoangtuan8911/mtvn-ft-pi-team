// Mục "Mã PIN admin" (chỉ admin) — H5 cũ: đổi PIN lưu ở mục cloud admin_pin (chuỗi).
// Chưa từng đổi thì PIN hiện tại là PIN mặc định. Lưu ý: bản cũ KHÔNG dùng PIN này để đăng nhập (chỉ lưu lại).
import { useState } from 'react'
import { Lock } from 'lucide-react'
import { useData } from '../../data/DataContext.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { Card, Field, Input, Button, useFlash, FlashText } from '../../ui/ui.jsx'
import { DEFAULT_ADMIN_PIN } from '../../lib/auth.js'
import { changePin } from '../../lib/settings.js'

export default function AdminPin() {
  const t = useT()
  const { data, save } = useData()
  const [f, setF] = useState({ cur: '', a: '', b: '' })
  const [msg, flash] = useFlash()
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async () => {
    const r = changePin(data.admin_pin || DEFAULT_ADMIN_PIN, f.cur, f.a, f.b)
    if (r.error) return flash(t(r.error))
    await save('admin_pin', r.pin)
    setF({ cur: '', a: '', b: '' })
    flash(t('Đã đổi PIN'))
  }

  return (
    <Card title={t('Mã PIN admin')} icon={Lock}>
      <p className="text-xs text-slate-500 mb-3">
        {t('Chưa đổi lần nào thì PIN mặc định vẫn dùng. PIN chỉ được lưu để tương thích bản cũ; đăng nhập dùng tài khoản.')}
      </p>
      <div className="space-y-2 max-w-xs">
        <Field label={t('PIN hiện tại')}>
          <Input type="password" value={f.cur} onChange={set('cur')} />
        </Field>
        <Field label={t('PIN mới (≥ 4 ký tự)')}>
          <Input type="password" value={f.a} onChange={set('a')} />
        </Field>
        <Field label={t('Xác nhận PIN mới')}>
          <Input type="password" value={f.b} onChange={set('b')} onKeyDown={(e) => e.key === 'Enter' && submit()} />
        </Field>
        <Button variant="primary" onClick={submit}>
          {t('Đổi PIN')}
        </Button>
        <FlashText msg={msg} />
      </div>
    </Card>
  )
}
