// Mục "Tài khoản" (chỉ admin) — tạo / xóa user, gán Profile, đặt lại mật khẩu. Không chỉnh Hiện/Sửa riêng.
import { useState } from 'react'
import { UserCog, ChevronLeft, KeyRound, Plus, Trash2 } from 'lucide-react'
import { useData } from '../../data/DataContext.jsx'
import { useAuth } from '../../lib/AuthContext.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { Card, Field, Input, Select, Button, Badge, Empty, useFlash, FlashText, cx } from '../../ui/ui.jsx'
import { adminResetPassword, addUser, setUserProfile, deleteUser } from '../../lib/settings.js'

function UserDetail({ u, users, profiles, onBack }) {
  const t = useT()
  const { save } = useData()
  const [pw, setPw] = useState({ a: '', b: '' })
  const [msg, flash] = useFlash()
  const pf = profiles.list.find((p) => p.id === u.profileId)

  const reset = async () => {
    const r = adminResetPassword(users, u.id, pw.a, pw.b)
    if (r.error) return flash(t(r.error))
    await save('app_users', r.users)
    setPw({ a: '', b: '' })
    flash(t('Đã đặt lại mật khẩu cho {u}', { u: u.login }))
  }

  const changeProfile = async (profileId) => {
    const r = setUserProfile(users, profiles, u.id, profileId)
    if (r.error) return flash(t(r.error))
    await save('app_users', r.users)
    flash(t('Đã gán profile'))
  }

  const del = async () => {
    if (!confirm(t('Xóa tài khoản "{u}"?', { u: u.login }))) return
    const r = deleteUser(users, u.id)
    if (r.error) return flash(t(r.error))
    await save('app_users', r.users)
    onBack()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <Button size="sm" variant="ghost" icon={ChevronLeft} className="md:hidden" onClick={onBack}>
          {t('Danh sách')}
        </Button>
        <b className="text-slate-800">{u.name || u.login}</b>
        <span className="font-mono text-xs text-slate-500">{u.login}</span>
        {pf && <Badge color={pf.isAdmin ? '#7c3aed' : '#64748b'}>{pf.name}</Badge>}
      </div>

      <div className="rounded-lg border border-slate-200 p-3">
        <Field label={t('Profile')}>
          <Select
            value={u.profileId || ''}
            onChange={(e) => changeProfile(e.target.value)}
            options={profiles.list.map((p) => ({ value: p.id, label: p.name + (p.isAdmin ? ' (Admin)' : '') }))}
          />
        </Field>
        <FlashText msg={msg} />
      </div>

      <div className="rounded-lg border border-slate-200 p-3">
        <div className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
          <KeyRound size={14} /> {t('Đặt lại mật khẩu')}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Field label={t('Mật khẩu mới (≥ 4 ký tự)')}>
            <Input type="password" autoComplete="new-password" value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} />
          </Field>
          <Field label={t('Xác nhận mật khẩu mới')}>
            <Input type="password" autoComplete="new-password" value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && reset()} />
          </Field>
        </div>
        <Button variant="primary" className="mt-2" onClick={reset}>
          {t('Đặt lại mật khẩu')}
        </Button>
      </div>

      <Button variant="danger" icon={Trash2} onClick={del}>
        {t('Xóa tài khoản')}
      </Button>
    </div>
  )
}

function NewUser({ users, profiles, onDone }) {
  const t = useT()
  const { save } = useData()
  const [f, setF] = useState({ login: '', name: '', pw: '', profileId: profiles.list[0]?.id || '' })
  const [msg, flash] = useFlash()
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async () => {
    const r = addUser(users, profiles, f)
    if (r.error) return flash(t(r.error))
    await save('app_users', r.users)
    const created = r.users.list.find((x) => x.login === String(f.login).trim().toLowerCase())
    onDone(created?.id || '')
  }
  return (
    <div className="rounded-lg border border-dashed border-slate-300 p-3 space-y-2">
      <div className="text-sm font-semibold text-slate-700">{t('Tạo tài khoản mới')}</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <Field label={t('Tên đăng nhập')}>
          <Input value={f.login} onChange={set('login')} autoComplete="off" />
        </Field>
        <Field label={t('Tên hiển thị')}>
          <Input value={f.name} onChange={set('name')} />
        </Field>
        <Field label={t('Mật khẩu (≥ 4 ký tự)')}>
          <Input type="password" autoComplete="new-password" value={f.pw} onChange={set('pw')} />
        </Field>
        <Field label={t('Profile')}>
          <Select
            value={f.profileId}
            onChange={set('profileId')}
            options={profiles.list.map((p) => ({ value: p.id, label: p.name + (p.isAdmin ? ' (Admin)' : '') }))}
          />
        </Field>
      </div>
      <Button variant="primary" icon={Plus} onClick={submit}>
        {t('Tạo')}
      </Button>
      <FlashText msg={msg} />
    </div>
  )
}

export default function UsersAdmin() {
  const t = useT()
  const { users, profiles } = useAuth()
  const [sel, setSel] = useState('')
  const [creating, setCreating] = useState(false)
  const cur = users.list.find((u) => u.id === sel)
  const pfName = (id) => profiles.list.find((p) => p.id === id)?.name || '—'

  return (
    <Card title={t('Tài khoản')} icon={UserCog}>
      <p className="text-xs text-slate-500 mb-3">{t('Mỗi tài khoản gán một Profile. Quyền xem / sửa lấy từ Profile, không chỉnh riêng trên user.')}</p>
      <div className="grid grid-cols-1 md:grid-cols-[16rem_1fr] gap-4">
        <div className={cx('space-y-2 self-start', cur && !creating && 'hidden md:block')}>
          <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-[28rem] overflow-auto">
            {users.list.map((u) => {
              const pf = profiles.list.find((p) => p.id === u.profileId)
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setCreating(false)
                    setSel(u.id)
                  }}
                  className={cx('w-full flex items-center gap-2 px-3 py-2 text-left text-sm', sel === u.id && !creating ? 'bg-brand-50' : 'hover:bg-slate-50')}
                >
                  <span className="flex-1 min-w-0">
                    <span className="block truncate font-medium text-slate-800">{u.name || u.login}</span>
                    <span className="block truncate font-mono text-[11px] text-slate-500">{u.login}</span>
                  </span>
                  <Badge color={pf?.isAdmin ? '#7c3aed' : '#64748b'}>{pfName(u.profileId)}</Badge>
                </button>
              )
            })}
            {!users.list.length && <div className="text-xs text-slate-400 p-3">{t('Chưa có tài khoản nào.')}</div>}
          </div>
          <Button size="sm" icon={Plus} className="w-full" disabled={!profiles.list.length} onClick={() => { setCreating(true); setSel('') }}>
            {t('Tạo tài khoản')}
          </Button>
        </div>
        <div className={cx(!cur && !creating && 'hidden md:block')}>
          {creating ? (
            <NewUser
              users={users}
              profiles={profiles}
              onDone={(id) => {
                setCreating(false)
                setSel(id)
              }}
            />
          ) : cur ? (
            <UserDetail key={cur.id} u={cur} users={users} profiles={profiles} onBack={() => setSel('')} />
          ) : (
            <Empty icon={UserCog}>{t('Chọn một tài khoản để gán profile / đặt lại mật khẩu, hoặc tạo mới.')}</Empty>
          )}
        </div>
      </div>
    </Card>
  )
}
