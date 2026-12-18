// Bộ thành phần giao diện dùng chung cho mọi tab.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, X, Check } from 'lucide-react'
import { useT } from '../i18n/i18n.jsx'

export const cx = (...a) => a.filter(Boolean).join(' ')

export function Card({ title, icon: Icon, actions, children, className, bodyClass }) {
  return (
    <section className={cx('bg-white rounded-xl border border-slate-200 shadow-sm', className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center gap-2 px-4 py-2.5 border-b border-slate-100">
          {Icon && <Icon size={16} className="text-brand-600 shrink-0" />}
          {title && <h3 className="text-sm font-semibold text-slate-800 truncate min-w-0">{title}</h3>}
          <div className="ml-auto flex items-center gap-1.5 flex-wrap justify-end">{actions}</div>
        </header>
      )}
      <div className={cx('p-4', bodyClass)}>{children}</div>
    </section>
  )
}

const BTN = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 border-brand-600',
  secondary: 'bg-white text-slate-700 hover:bg-slate-50 border-slate-300',
  danger: 'bg-white text-red-600 hover:bg-red-50 border-red-300',
  ghost: 'bg-transparent text-slate-600 hover:bg-slate-100 border-transparent',
  success: 'bg-emerald-600 text-white hover:bg-emerald-700 border-emerald-600',
}
export function Button({ variant = 'secondary', size = 'md', icon: Icon, children, className, ...p }) {
  const sz = size === 'sm' ? 'h-7 px-2 text-xs gap-1' : 'h-9 px-3 text-sm gap-1.5'
  return (
    <button
      type="button"
      className={cx(
        'inline-flex items-center justify-center rounded-lg border font-medium transition disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap',
        sz,
        BTN[variant],
        className,
      )}
      {...p}
    >
      {Icon && <Icon size={size === 'sm' ? 13 : 15} />}
      {children}
    </button>
  )
}

export function IconButton({ icon: Icon, title, className, ...p }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      className={cx('p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30', className)}
      {...p}
    >
      <Icon size={15} />
    </button>
  )
}

/** Hàng nút / mục con (menu tab con, mục Cài đặt, chọn người...): luôn tự xuống dòng, không bắt vuốt ngang trên điện thoại.
 *  Dùng cho mọi hàng nút mới để nhóm nào thêm mục cũng tự gọn. */
export function ChipRow({ as: Tag = 'div', className, children }) {
  return <Tag className={cx('flex flex-wrap gap-1.5', className)}>{children}</Tag>
}

export function Modal({ open, onClose, title, children, footer, width = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return
    const h = (e) => e.key === 'Escape' && onClose && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[1000] bg-slate-900/50 flex items-start sm:items-center justify-center p-3 overflow-auto" onMouseDown={(e) => e.target === e.currentTarget && onClose && onClose()}>
      <div className={cx('bg-white rounded-2xl shadow-xl w-full my-6', width)}>
        <div className="flex items-center px-5 py-3 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">{title}</h2>
          <IconButton icon={X} title="Đóng" className="ml-auto" onClick={onClose} />
        </div>
        <div className="p-5 max-h-[75vh] overflow-auto">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-slate-100 flex justify-end gap-2 flex-wrap">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function Field({ label, hint, children, className }) {
  return (
    <label className={cx('block text-xs font-medium text-slate-600', className)}>
      {label && <span className="block mb-1">{label}</span>}
      {children}
      {hint && <span className="block mt-0.5 text-[11px] text-slate-400 font-normal">{hint}</span>}
    </label>
  )
}

const INPUT = 'w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-200 focus:border-brand-500 disabled:bg-slate-50'
export const Input = ({ className, ...p }) => <input className={cx(INPUT, className)} {...p} />
export const TextArea = ({ className, ...p }) => <textarea className={cx(INPUT, 'h-auto py-2 min-h-[72px]', className)} {...p} />
export function Select({ className, options, ...p }) {
  return (
    <select className={cx(INPUT, 'pr-8', className)} {...p}>
      {options.map((o) => {
        const v = typeof o === 'object' ? o.value : o
        const l = typeof o === 'object' ? o.label : o
        return (
          <option key={v} value={v}>
            {l}
          </option>
        )
      })}
    </select>
  )
}

/** Thanh tiến trình có % (done / total). label: chữ bên trái, vd "Đã đọc 3/11 phần". */
export function ProgressBar({ done, total, label, tone = 'brand' }) {
  const pct = total ? Math.round((done / total) * 100) : 0
  const bar = tone === 'red' ? 'from-red-400 to-red-600' : 'from-brand-400 to-brand-600'
  return (
    <div className="w-full max-w-xs">
      <div className="flex justify-between gap-2 text-xs text-slate-500 mb-1">
        <span>{label}</span>
        <span className="font-semibold text-slate-700">{pct}%</span>
      </div>
      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
        <div className={cx('h-full rounded-full bg-linear-to-r transition-all duration-300', bar)} style={{ width: pct + '%' }} />
      </div>
    </div>
  )
}

export function Badge({ children, color = '#64748b', bg, className, title }) {
  return (
    <span
      title={title}
      className={cx('inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap', className)}
      style={{ color, background: bg || color + '1a' }}
    >
      {children}
    </span>
  )
}

/** Nút chọn nhiều (bộ lọc). selected rỗng = tất cả. */
export function MultiFilter({ label, items, selected, onChange, colorOf }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])
  const text = !selected.length ? t('Tất cả') : selected.length === 1 ? String(selected[0]) : selected.length + ' ' + t('mục')
  const toggle = (v) => onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v])
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cx(
          'h-8 px-2.5 text-xs border rounded-lg bg-white inline-flex items-center gap-1 max-w-[14rem]',
          selected.length ? 'border-brand-400 text-brand-700 bg-brand-50' : 'border-slate-300 text-slate-700',
        )}
      >
        <span className="truncate">
          {label}: <b className="font-semibold">{text}</b>
        </span>
        <ChevronDown size={13} className="shrink-0 opacity-60" />
      </button>
      {open && (
        <div className="absolute z-50 mt-1 left-0 bg-white border border-slate-200 rounded-lg shadow-lg py-1 min-w-[13rem] max-h-72 overflow-auto">
          <button type="button" onClick={() => onChange([])} className="w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-slate-50">
            <span className="w-4">{!selected.length && <Check size={13} />}</span>
            {t('Tất cả')}
          </button>
          {items.map((v) => (
            <button type="button" key={v} onClick={() => toggle(v)} className="w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-slate-50 text-left">
              <span className="w-4 text-brand-600">{selected.includes(v) && <Check size={13} />}</span>
              <span style={colorOf ? { color: colorOf(v) } : undefined}>{v}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Nhóm nút chọn một (dạng tab nhỏ). */
export function Segmented({ value, onChange, options, size = 'md' }) {
  return (
    <div className="inline-flex rounded-lg bg-slate-100 p-0.5 flex-wrap">
      {options.map((o) => {
        const v = typeof o === 'object' ? o.value : o
        const l = typeof o === 'object' ? o.label : o
        const Icon = typeof o === 'object' ? o.icon : null
        return (
          <button
            type="button"
            key={v}
            onClick={() => onChange(v)}
            className={cx(
              'inline-flex items-center gap-1 rounded-md font-medium transition',
              size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm',
              value === v ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900',
            )}
          >
            {Icon && <Icon size={14} />}
            {l}
          </button>
        )
      })}
    </div>
  )
}

export function Empty({ icon: Icon, children }) {
  return (
    <div className="text-center text-sm text-slate-400 py-10">
      {Icon && <Icon size={28} className="mx-auto mb-2 opacity-60" />}
      {children}
    </div>
  )
}

export function Stat({ label, value, sub, color = '#0f172a', icon: Icon }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
      <div className="flex items-center gap-1.5 text-xs text-slate-500">
        {Icon && <Icon size={14} />}
        {label}
      </div>
      <div className="text-2xl font-bold mt-1" style={{ color }}>
        {value}
      </div>
      {sub && <div className="text-[11px] text-slate-400 mt-0.5">{sub}</div>}
    </div>
  )
}

/** Thông báo nhỏ tự tắt */
export function useFlash(ms = 3500) {
  const [msg, setMsg] = useState('')
  const timer = useRef(null)
  const flash = (s) => {
    setMsg(s)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setMsg(''), ms)
  }
  return [msg, flash]
}
export function FlashText({ msg, tone }) {
  if (!msg) return null
  const ok = tone ? tone === 'ok' : !/(lỗi|không|error|cannot|could not|failed|incorrect|not match|must)/i.test(msg)
  return <div className={cx('text-sm font-medium mt-2', ok ? 'text-emerald-700' : 'text-amber-700')}>{msg}</div>
}

/** Lịch sử sửa (EditHistoryBox) */
export function EditHistory({ items }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const list = Array.isArray(items) ? items : []
  if (!list.length) return null
  return (
    <div className="mt-2 text-[11px]">
      <button type="button" className="text-slate-500 hover:text-slate-800 underline" onClick={() => setOpen(!open)}>
        {t('Lịch sử sửa')} ({list.length})
      </button>
      {open && (
        <ul className="mt-1 max-h-40 overflow-auto border border-slate-100 rounded-lg divide-y divide-slate-100">
          {list.map((h, i) => (
            <li key={i} className="px-2 py-1 flex gap-2">
              <span className="text-slate-400 font-mono">{h.at}</span>
              <b className="text-slate-600">{h.who}</b>
              <span className="text-slate-600">{h.what}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function confirmDo(msg) {
  return window.confirm(msg)
}

/** Nhắc khi chỉ có quyền xem (bản cũ dùng NeedLogin). */
export function ViewOnlyNote({ show, children }) {
  if (!show) return null
  return (
    <div className="mb-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-medium">
      {children || 'Chế độ xem — đăng nhập hoặc xin quyền để chỉnh sửa'}
    </div>
  )
}
