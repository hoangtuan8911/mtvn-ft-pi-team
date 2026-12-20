import { useRef, useState } from 'react'
import { LogIn, LogOut, HelpCircle, Cloud, CloudOff, RefreshCw, RotateCw, FileJson, FlaskConical } from 'lucide-react'
import { useData } from '../data/DataContext.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { useLang } from '../i18n/i18n.jsx'
import { Badge } from '../ui/ui.jsx'
import Clock, { PhoneClock } from './Clock.jsx'
import NotifBell from './NotifBell.jsx'
import LoginModal from './LoginModal.jsx'

function SourceBadge() {
  const { source, status } = useData()
  const { t } = useLang()
  if (source === 'demo') return <Badge color="#7c3aed"><FlaskConical size={12} className="mr-1" />{t('Dữ liệu mẫu')}</Badge>
  if (source === 'file') return <Badge color="#0369a1"><FileJson size={12} className="mr-1" />{t('Đang xem file backup')}</Badge>
  if (status === 'connected') return <Badge color="#15803d"><Cloud size={12} className="mr-1" />{t('Cloud đã kết nối')}</Badge>
  if (status === 'connecting') return <Badge color="#a16207"><RefreshCw size={12} className="mr-1 animate-spin" />{t('Đang kết nối…')}</Badge>
  return <Badge color="#dc2626"><CloudOff size={12} className="mr-1" />{t('Không kết nối được cloud')}</Badge>
}

// Tải lại trang, lấy bản mới nhất (thêm ?v=... để trình duyệt không dùng trang cũ trong bộ nhớ đệm).
// Cần khi mở app từ bookmark / màn hình chính iPhone. main.jsx xóa ?v= khỏi địa chỉ sau khi mở.
function HardReload() {
  const { t } = useLang()
  const { editCount } = useData()
  const reload = () => {
    if (editCount && !window.confirm(t('Có thay đổi chưa lưu lên cloud, tải lại sẽ mất. Vẫn tải lại?'))) return
    const u = new URL(window.location.href)
    u.searchParams.set('v', Date.now())
    window.location.replace(u.toString())
  }
  return (
    <button type="button" onClick={reload} title={t('Tải lại trang (lấy bản mới nhất)')} className="p-1.5 sm:p-2 rounded-lg text-slate-500 hover:bg-slate-100">
      <RotateCw size={17} />
    </button>
  )
}

export default function Header({ onHelp }) {
  const { lang, setLang, t } = useLang()
  const { sess, logout } = useAuth()
  const [loginOpen, setLoginOpen] = useState(false)
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="flex items-center gap-2 sm:gap-3 px-3 sm:px-5 py-2">
        <img src="./takkebong-logo-192.png" alt="TaKebong" className="w-10 h-10 sm:w-11 sm:h-11 object-contain shrink-0" />
        <div className="min-w-0">
          <h1 className="text-[15px] sm:text-xl font-bold text-slate-800 leading-tight sm:truncate">Field Tech PI Dashboard v2</h1>
          <div className="text-[11px] text-slate-500 truncate">PI Field Service · MT Vietnam</div>
        </div>
        <div className="hidden md:block ml-2">
          <SourceBadge />
        </div>
        <div className="ml-auto flex items-center gap-0.5 sm:gap-2">
          <Clock />
          <div className="flex rounded-md border border-slate-200 overflow-hidden text-[11px] font-bold">
            {['vi', 'en'].map((l) => (
              <button key={l} type="button" onClick={() => setLang(l)} className={'px-2 py-1 ' + (lang === l ? 'bg-brand-600 text-white' : 'bg-white text-slate-500')}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          <button type="button" onClick={onHelp} title={t('Hướng dẫn')} className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-1.5 rounded-lg text-sm text-slate-600 hover:bg-slate-100">
            <HelpCircle size={18} />
            <span className="hidden lg:inline">{t('Hướng dẫn')}</span>
          </button>
          <HardReload />
          <NotifBell />
          {sess ? (
            <div className="flex items-center gap-1">
              <span className="hidden sm:inline text-xs px-2 py-1 rounded-full bg-emerald-50 text-emerald-800 font-semibold max-w-[150px] truncate" title={sess.login}>
                {sess.name || sess.login}
                {sess.profileName ? ` · ${sess.profileName}` : sess.role === 'admin' ? ' · admin' : ''}
              </span>
              <button type="button" onClick={logout} title={t('Đăng xuất')} className="p-1.5 sm:p-2 rounded-lg text-slate-500 hover:bg-slate-100">
                <LogOut size={17} />
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setLoginOpen(true)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 text-white text-sm font-medium">
              <LogIn size={15} />
              <span className="hidden sm:inline">{t('Đăng nhập')}</span>
            </button>
          )}
        </div>
      </div>
      <div className="md:hidden px-3 pb-2 flex items-center justify-between gap-2">
        <div className="flex flex-col items-start gap-1 min-w-0">
          <SourceBadge />
          {/* Điện thoại: tên hiển thị (hàng trên không đủ chỗ) */}
          {sess && (
            <span className="sm:hidden text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-semibold max-w-full truncate" title={sess.login}>
              {sess.name || sess.login}
              {sess.profileName ? ` · ${sess.profileName}` : sess.role === 'admin' ? ' · admin' : ''}
            </span>
          )}
        </div>
        <PhoneClock />
      </div>
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </header>
  )
}
