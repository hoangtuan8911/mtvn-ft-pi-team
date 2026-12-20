// Mục "Profile" (chỉ admin) — tạo / sửa / xóa profile; ma trận Hiện · Sửa theo tab. User không chỉnh quyền riêng.
import { useState } from 'react'
import { IdCard, ChevronLeft, Plus, Trash2 } from 'lucide-react'
import { useData } from '../../data/DataContext.jsx'
import { useAuth } from '../../lib/AuthContext.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { Card, Field, Input, Button, Badge, Empty, useFlash, FlashText, cx } from '../../ui/ui.jsx'
import { PERM_KEYS } from '../../data/normalize.js'
import { addProfile, updateProfile, toggleProfilePerm, deleteProfile } from '../../lib/settings.js'

function ProfileDetail({ p, profiles, users, onBack }) {
  const t = useT()
  const { save } = useData()
  const [name, setName] = useState(p.name)
  const [msg, flash] = useFlash()
  const used = users.list.filter((u) => u.profileId === p.id).length

  const saveName = async () => {
    const r = updateProfile(profiles, p.id, { name, isAdmin: p.isAdmin })
    if (r.error) return flash(t(r.error))
    await save('profiles', r.profiles)
    flash(t('Đã lưu tên profile'))
  }

  const toggleAdmin = async () => {
    const r = updateProfile(profiles, p.id, { isAdmin: !p.isAdmin })
    if (r.error) return flash(t(r.error))
    await save('profiles', r.profiles)
  }

  const del = async () => {
    const r = deleteProfile(profiles, users, p.id)
    if (r.error) return flash(t(r.error))
    if (!confirm(t('Xóa profile "{n}"?', { n: p.name }))) return
    await save('profiles', r.profiles)
    onBack()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <Button size="sm" variant="ghost" icon={ChevronLeft} className="md:hidden" onClick={onBack}>
          {t('Danh sách')}
        </Button>
        <b className="text-slate-800">{p.name}</b>
        {p.isAdmin && <Badge color="#7c3aed">Admin</Badge>}
        <span className="text-xs text-slate-500">{t('{n} tài khoản', { n: used })}</span>
      </div>

      <div className="rounded-lg border border-slate-200 p-3 space-y-2">
        <Field label={t('Tên profile')}>
          <div className="flex flex-wrap gap-2">
            <Input className="flex-1 min-w-[10rem]" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveName()} />
            <Button variant="primary" onClick={saveName}>
              {t('Lưu tên')}
            </Button>
          </div>
        </Field>
        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input type="checkbox" className="w-4 h-4 accent-violet-600" checked={!!p.isAdmin} onChange={toggleAdmin} />
          {t('Profile Admin (sửa mọi tab + mục Cài đặt admin)')}
        </label>
        <FlashText msg={msg} />
      </div>

      <div className="rounded-lg border border-slate-200 p-3">
        <div className="text-sm font-semibold text-slate-700 mb-2">{t('Quyền theo tab')}</div>
        {p.isAdmin && (
          <p className="text-xs text-violet-700 mb-2">{t('Admin sửa được tất cả. Bỏ chọn "Hiện" để ẩn bớt tab cho gọn; Cài đặt luôn hiện để mở lại.')}</p>
        )}
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[11px] text-slate-500 text-left">
              <th className="font-semibold py-1">{t('Tab')}</th>
              <th className="font-semibold w-16 text-center">{t('Hiện')}</th>
              {!p.isAdmin && <th className="font-semibold w-16 text-center">{t('Sửa')}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {PERM_KEYS.map((k) => {
              const e = p.perms[k.id]
              return (
                <tr key={k.id} className={cx(!e.show && 'text-slate-400')}>
                  <td className="py-1.5">{t(k.label)}</td>
                  <td className="text-center">
                    <input
                      type="checkbox"
                      className="w-4 h-4 accent-brand-600"
                      checked={e.show}
                      onChange={() => save('profiles', toggleProfilePerm(profiles, p.id, k.id, 'show').profiles)}
                    />
                  </td>
                  {!p.isAdmin && (
                    <td className="text-center">
                      <input
                        type="checkbox"
                        className="w-4 h-4 accent-emerald-600"
                        checked={e.edit}
                        disabled={!e.show}
                        onChange={() => save('profiles', toggleProfilePerm(profiles, p.id, k.id, 'edit').profiles)}
                      />
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <Button variant="danger" icon={Trash2} disabled={used > 0} title={used ? t('Còn tài khoản đang dùng profile này') : ''} onClick={del}>
        {t('Xóa profile')}
      </Button>
    </div>
  )
}

function NewProfile({ profiles, onDone }) {
  const t = useT()
  const { save } = useData()
  const [name, setName] = useState('')
  const [msg, flash] = useFlash()
  const submit = async () => {
    const r = addProfile(profiles, { name })
    if (r.error) return flash(t(r.error))
    await save('profiles', r.profiles)
    const created = r.profiles.list[r.profiles.list.length - 1]
    onDone(created.id)
  }
  return (
    <div className="rounded-lg border border-dashed border-slate-300 p-3 space-y-2">
      <div className="text-sm font-semibold text-slate-700">{t('Tạo profile mới')}</div>
      <Field label={t('Tên profile')}>
        <Input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
      </Field>
      <Button variant="primary" icon={Plus} onClick={submit}>
        {t('Tạo')}
      </Button>
      <FlashText msg={msg} />
    </div>
  )
}

export default function ProfilesAdmin() {
  const t = useT()
  const { profiles, users } = useAuth()
  const [sel, setSel] = useState('')
  const [creating, setCreating] = useState(false)
  const cur = profiles.list.find((p) => p.id === sel)

  return (
    <Card title={t('Profile')} icon={IdCard}>
      <p className="text-xs text-slate-500 mb-3">{t('Profile quyết định user được xem / sửa những mục nào. Gán profile cho từng tài khoản ở mục Tài khoản.')}</p>
      <div className="grid grid-cols-1 md:grid-cols-[16rem_1fr] gap-4">
        <div className={cx('space-y-2 self-start', cur && !creating && 'hidden md:block')}>
          <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-[28rem] overflow-auto">
            {profiles.list.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setCreating(false)
                  setSel(p.id)
                }}
                className={cx('w-full flex items-center gap-2 px-3 py-2 text-left text-sm', sel === p.id && !creating ? 'bg-brand-50' : 'hover:bg-slate-50')}
              >
                <span className="flex-1 min-w-0 truncate font-medium text-slate-800">{p.name}</span>
                {p.isAdmin && <Badge color="#7c3aed">Admin</Badge>}
              </button>
            ))}
            {!profiles.list.length && <div className="text-xs text-slate-400 p-3">{t('Chưa có profile nào.')}</div>}
          </div>
          <Button size="sm" icon={Plus} className="w-full" onClick={() => { setCreating(true); setSel('') }}>
            {t('Tạo profile')}
          </Button>
        </div>
        <div className={cx(!cur && !creating && 'hidden md:block')}>
          {creating ? (
            <NewProfile
              profiles={profiles}
              onDone={(id) => {
                setCreating(false)
                setSel(id)
              }}
            />
          ) : cur ? (
            <ProfileDetail key={cur.id} p={cur} profiles={profiles} users={users} onBack={() => setSel('')} />
          ) : (
            <Empty icon={IdCard}>{t('Chọn một profile để sửa quyền, hoặc tạo profile mới.')}</Empty>
          )}
        </div>
      </div>
    </Card>
  )
}
