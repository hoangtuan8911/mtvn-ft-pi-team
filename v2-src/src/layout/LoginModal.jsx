import { useState } from 'react'
import { LogIn, KeyRound } from 'lucide-react'
import { Modal, Field, Input, Button, Segmented } from '../ui/ui.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { useT } from '../i18n/i18n.jsx'

export default function LoginModal({ open, onClose }) {
  const t = useT()
  const { login, resetPassword } = useAuth()
  const [mode, setMode] = useState('login')
  const [f, setF] = useState({ login: '', pw: '', adminLogin: '', adminPw: '', target: '', npw: '', npw2: '' })
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function doLogin() {
    setBusy(true)
    const err = await login(f.login, f.pw)
    setBusy(false)
    if (err) return setMsg(t(err))
    setF({ ...f, pw: '' })
    setMsg('')
    onClose()
  }
  async function doReset() {
    if (f.npw !== f.npw2) return setMsg(t('Xác nhận mật khẩu không khớp'))
    setBusy(true)
    const err = await resetPassword({ adminLogin: f.adminLogin, adminPw: f.adminPw, target: f.target, newPw: f.npw })
    setBusy(false)
    setMsg(err ? t(err) : t('Đã đặt lại mật khẩu cho') + ' ' + f.target)
  }

  return (
    <Modal open={open} onClose={onClose} title={t('Đăng nhập')} width="max-w-sm">
      <div className="mb-4">
        <Segmented
          size="sm"
          value={mode}
          onChange={(m) => {
            setMode(m)
            setMsg('')
          }}
          options={[
            { value: 'login', label: t('Đăng nhập'), icon: LogIn },
            { value: 'reset', label: t('Đặt lại mật khẩu'), icon: KeyRound },
          ]}
        />
      </div>
      {mode === 'login' ? (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            doLogin()
          }}
        >
          <Field label={t('Tên đăng nhập')}>
            <Input autoFocus autoComplete="username" value={f.login} onChange={set('login')} />
          </Field>
          <Field label={t('Mật khẩu')}>
            <Input type="password" autoComplete="current-password" value={f.pw} onChange={set('pw')} />
          </Field>
          <Button type="submit" variant="primary" className="w-full" disabled={busy}>
            {t('Đăng nhập')}
          </Button>
        </form>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-slate-500">{t('Cần tài khoản admin để đặt lại mật khẩu cho người khác.')}</p>
          <Field label={t('Tài khoản admin')}>
            <Input value={f.adminLogin} onChange={set('adminLogin')} />
          </Field>
          <Field label={t('Mật khẩu admin')}>
            <Input type="password" value={f.adminPw} onChange={set('adminPw')} />
          </Field>
          <Field label={t('Tài khoản cần đặt lại')}>
            <Input value={f.target} onChange={set('target')} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label={t('Mật khẩu mới')}>
              <Input type="password" value={f.npw} onChange={set('npw')} />
            </Field>
            <Field label={t('Nhập lại')}>
              <Input type="password" value={f.npw2} onChange={set('npw2')} />
            </Field>
          </div>
          <Button variant="primary" className="w-full" disabled={busy} onClick={doReset}>
            {t('Đặt lại mật khẩu')}
          </Button>
        </div>
      )}
      {msg && <div className={'text-sm mt-3 font-medium ' + (msg.startsWith('Đã') ? 'text-emerald-700' : 'text-red-600')}>{msg}</div>}
    </Modal>
  )
}
