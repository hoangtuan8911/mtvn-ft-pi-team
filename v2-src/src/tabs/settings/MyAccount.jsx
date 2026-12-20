// Mục "Tài khoản của tôi": người đang đăng nhập tự đổi mật khẩu (ChangeMyPassword cũ).
import { useState } from 'react'
import { KeyRound } from 'lucide-react'
import { useData } from '../../data/DataContext.jsx'
import { useAuth } from '../../lib/AuthContext.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { Card, Field, Input, Button, Badge, useFlash, FlashText } from '../../ui/ui.jsx'
import { changeOwnPassword } from '../../lib/settings.js'

export default function MyAccount() {
  const t = useT()
  const { save } = useData()
  const { sess, users } = useAuth()
  const [f, setF] = useState({ cur: '', npw: '', npw2: '' })
  const [msg, flash] = useFlash()
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async () => {
    const r = changeOwnPassword(users, sess.login, f.cur, f.npw, f.npw2)
    if (r.error) return flash(t(r.error))
    await save('app_users', r.users)
    setF({ cur: '', npw: '', npw2: '' })
    flash(t('Đã đổi mật khẩu'))
  }

  return (
    <Card title={t('Đổi mật khẩu')} icon={KeyRound}>
      <div className="text-sm text-slate-600 mb-3 flex items-center gap-2 flex-wrap">
        {t('Tài khoản')}: <b className="text-slate-800">{sess.name || sess.login}</b>
        <span className="font-mono text-xs text-slate-500">{sess.login}</span>
        <Badge color={sess.role === 'admin' ? '#7c3aed' : '#64748b'}>{sess.profileName || sess.role}</Badge>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl">
        <Field label={t('Mật khẩu hiện tại')}>
          <Input type="password" autoComplete="current-password" value={f.cur} onChange={set('cur')} />
        </Field>
        <Field label={t('Mật khẩu mới (≥ 4 ký tự)')}>
          <Input type="password" autoComplete="new-password" value={f.npw} onChange={set('npw')} />
        </Field>
        <Field label={t('Xác nhận mật khẩu mới')}>
          <Input type="password" autoComplete="new-password" value={f.npw2} onChange={set('npw2')} onKeyDown={(e) => e.key === 'Enter' && submit()} />
        </Field>
      </div>
      <Button variant="primary" className="mt-3" onClick={submit}>
        {t('Đổi mật khẩu')}
      </Button>
      <FlashText msg={msg} />
    </Card>
  )
}
