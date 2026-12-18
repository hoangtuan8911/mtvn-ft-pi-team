// Mục "Tài khoản & phân quyền" (chỉ admin) — AppUsersAdmin cũ: chọn user → đặt lại mật khẩu, bật/tắt Hiện · Sửa từng tab.
// Lưu app_users đúng định dạng cũ: { list: [{ id, login, name, pw (hashPw), role, perms: { khóa: { show, edit } } }], rev }.
// Bản cũ không có thêm / xóa / đổi vai trò user trên giao diện — v2 giữ nguyên như vậy.
import { useState } from 'react'
import { ShieldCheck, ChevronLeft, KeyRound } from 'lucide-react'
import { useData } from '../../data/DataContext.jsx'
import { useAuth } from '../../lib/AuthContext.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { Card, Field, Input, Button, Badge, Empty, useFlash, FlashText, cx } from '../../ui/ui.jsx'
import { PERM_KEYS } from '../../data/normalize.js'
import { adminResetPassword, togglePerm } from '../../lib/settings.js'

function UserDetail({ u, users, onBack }) {
  const t = useT()
  const { save } = useData()
  const [pw, setPw] = useState({ a: '', b: '' })
  const [msg, flash] = useFlash()

  const reset = async () => {
    const r = adminResetPassword(users, u.id, pw.a, pw.b)
    if (r.error) return flash(t(r.error))
    await save('app_users', r.users)
    setPw({ a: '', b: '' })
    flash(t('Đã đặt lại mật khẩu cho {u}', { u: u.login }))
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <Button size="sm" variant="ghost" icon={ChevronLeft} className="md:hidden" onClick={onBack}>
          {t('Danh sách')}
        </Button>
        <b className="text-slate-800">{u.name || u.login}</b>
        <span className="font-mono text-xs text-slate-500">{u.login}</span>
        <Badge color={u.role === 'admin' ? '#7c3aed' : '#64748b'}>{u.role}</Badge>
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
        <FlashText msg={msg} />
      </div>

      <div className="rounded-lg border border-slate-200 p-3">
        <div className="text-sm font-semibold text-slate-700 mb-2">{t('Quyền theo tab')}</div>
        {u.role === 'admin' && (
          <p className="text-xs text-violet-700 mb-2">{t('Admin sửa được tất cả. Bỏ chọn "Hiện" để ẩn bớt tab cho gọn; Cài đặt luôn hiện để mở lại.')}</p>
        )}
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[11px] text-slate-500 text-left">
              <th className="font-semibold py-1">{t('Tab')}</th>
              <th className="font-semibold w-16 text-center">{t('Hiện')}</th>
              {u.role !== 'admin' && <th className="font-semibold w-16 text-center">{t('Sửa')}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {PERM_KEYS.map((k) => {
              const p = u.perms[k.id]
              return (
                <tr key={k.id} className={cx(!p.show && 'text-slate-400')}>
                  <td className="py-1.5">{t(k.label)}</td>
                  <td className="text-center">
                    <input type="checkbox" className="w-4 h-4 accent-brand-600" checked={p.show} onChange={() => save('app_users', togglePerm(users, u.id, k.id, 'show'))} />
                  </td>
                  {u.role !== 'admin' && (
                    <td className="text-center">
                      <input
                        type="checkbox"
                        className="w-4 h-4 accent-emerald-600"
                        checked={p.edit}
                        disabled={!p.show}
                        onChange={() => save('app_users', togglePerm(users, u.id, k.id, 'edit'))}
                      />
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function UsersAdmin() {
  const t = useT()
  const { users } = useAuth()
  const [sel, setSel] = useState('')
  const cur = users.list.find((u) => u.id === sel)

  return (
    <Card title={t('Tài khoản & phân quyền')} icon={ShieldCheck}>
      <div className="grid grid-cols-1 md:grid-cols-[16rem_1fr] gap-4">
        {/* Trên điện thoại: đang chọn user thì ẩn danh sách */}
        <div className={cx('border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-[28rem] overflow-auto self-start', cur && 'hidden md:block')}>
          {users.list.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => setSel(u.id)}
              className={cx('w-full flex items-center gap-2 px-3 py-2 text-left text-sm', sel === u.id ? 'bg-brand-50' : 'hover:bg-slate-50')}
            >
              <span className="flex-1 min-w-0">
                <span className="block truncate font-medium text-slate-800">{u.name || u.login}</span>
                <span className="block truncate font-mono text-[11px] text-slate-500">{u.login}</span>
              </span>
              <Badge color={u.role === 'admin' ? '#7c3aed' : '#64748b'}>{u.role}</Badge>
            </button>
          ))}
          {!users.list.length && <div className="text-xs text-slate-400 p-3">{t('Chưa có tài khoản nào.')}</div>}
        </div>
        <div className={cx(!cur && 'hidden md:block')}>
          {cur ? <UserDetail key={cur.id} u={cur} users={users} onBack={() => setSel('')} /> : <Empty icon={ShieldCheck}>{t('Chọn một tài khoản để đặt lại mật khẩu và phân quyền.')}</Empty>}
        </div>
      </div>
    </Card>
  )
}
