// Tab Cài đặt — chỉ người đã đăng nhập thấy (App lo phần này).
// Mọi người: đổi mật khẩu của mình. Admin (profile Admin): thành viên & kỹ năng, mục thái độ,
// Profile, Tài khoản, mã PIN admin, sao lưu / khôi phục.
// Dữ liệu: cfg, profiles, app_users, admin_pin (+ mọi mục khi sao lưu / khôi phục). Từng mục nằm trong src/tabs/settings/.
import { useState } from 'react'
import { KeyRound, Users, HeartHandshake, IdCard, UserCog, Lock, DatabaseBackup } from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { useT } from '../i18n/i18n.jsx'
import { cx, ChipRow } from '../ui/ui.jsx'
import MyAccount from './settings/MyAccount.jsx'
import TeamSkills from './settings/TeamSkills.jsx'
import AttItems from './settings/AttItems.jsx'
import ProfilesAdmin from './settings/ProfilesAdmin.jsx'
import UsersAdmin from './settings/UsersAdmin.jsx'
import AdminPin from './settings/AdminPin.jsx'
import Backup from './settings/Backup.jsx'

const SECTIONS = [
  { id: 'account', label: 'Tài khoản của tôi', icon: KeyRound, Panel: MyAccount },
  { id: 'team', label: 'Thành viên & kỹ năng', icon: Users, Panel: TeamSkills, admin: true },
  { id: 'att', label: 'Mục thái độ', icon: HeartHandshake, Panel: AttItems, admin: true },
  { id: 'profiles', label: 'Profile', icon: IdCard, Panel: ProfilesAdmin, admin: true },
  { id: 'users', label: 'Tài khoản', icon: UserCog, Panel: UsersAdmin, admin: true },
  { id: 'pin', label: 'Mã PIN admin', icon: Lock, Panel: AdminPin, admin: true },
  { id: 'backup', label: 'Sao lưu / Khôi phục', icon: DatabaseBackup, Panel: Backup, admin: true },
]

export default function Settings() {
  const t = useT()
  const { isAdmin, sess } = useAuth()
  const list = SECTIONS.filter((s) => !s.admin || isAdmin)
  const [cur, setCur] = useState('account')
  const sec = list.find((s) => s.id === cur) || list[0]
  const Panel = sec.Panel
  if (!sess) return <p className="text-sm text-slate-500">{t('Cần đăng nhập')}</p>

  return (
    <div className="flex flex-col md:flex-row gap-3 md:gap-4">
      {/* Menu mục: cột trái trên máy tính, tự xuống dòng trên điện thoại (không phải vuốt ngang) */}
      <ChipRow as="nav" className="md:w-56 shrink-0 md:flex-nowrap md:flex-col md:gap-1">
        {list.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setCur(s.id)}
            className={cx(
              'flex items-center gap-1.5 md:gap-2 px-2.5 md:px-3 py-1.5 md:py-2 rounded-lg text-[13px] md:text-sm font-medium whitespace-nowrap text-left transition',
              s.id === sec.id
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-white md:bg-transparent text-slate-600 hover:bg-slate-100 border border-slate-200 md:border-transparent',
            )}
          >
            <s.icon size={16} className="shrink-0" />
            {t(s.label)}
          </button>
        ))}
        {!isAdmin && <p className="hidden md:block text-[11px] text-slate-400 px-3 pt-2">{t('Các mục cấu hình khác chỉ admin thấy.')}</p>}
      </ChipRow>
      <div className="flex-1 min-w-0 space-y-4">
        <Panel />
      </div>
    </div>
  )
}
