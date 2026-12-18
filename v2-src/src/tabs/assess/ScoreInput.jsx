// Ô nhập điểm 0–10: nút −, ô chọn điểm (bấm đúp để gõ số), nút +. Tô màu theo thang điểm.
// att = true → nhãn thái độ (Rất tệ … Rất tốt); readOnly → chỉ hiện điểm.
import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { scoreColor, scoreBg, skillLabel, attLabel } from '../../lib/scores.js'
import { useT } from '../../i18n/i18n.jsx'

export default function ScoreInput({ value, onChange, att, readOnly }) {
  const t = useT()
  const [typing, setTyping] = useState(false)
  const [text, setText] = useState('')
  const v = value == null || value === '' ? null : Number(value)
  const label = (n) => t(att ? attLabel(n) : skillLabel(n))
  const style = { background: scoreBg(v), color: scoreColor(v), borderColor: v == null ? '#cbd5e1' : scoreColor(v) }

  if (readOnly)
    return (
      <div className="h-9 rounded-lg flex items-center justify-center text-xs font-bold px-2" style={style}>
        {v == null ? '—' : `${v} – ${label(v)}`}
      </div>
    )

  // Nhận chuỗi người dùng nhập: rỗng = xóa điểm; ngoài 0–10 thì bỏ qua
  const apply = (raw) => {
    const s = String(raw ?? '').trim()
    if (s === '') return onChange(null)
    const n = Math.round(Number(s))
    if (Number.isFinite(n) && n >= 0 && n <= 10) onChange(n)
  }
  const btn = 'h-9 w-9 shrink-0 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-30 flex items-center justify-center'
  return (
    <div className="flex items-center gap-1">
      <button type="button" className={btn} disabled={v == null} onClick={() => onChange(v <= 0 ? null : v - 1)} aria-label="-1">
        <Minus size={14} />
      </button>
      {typing ? (
        <input
          type="number"
          min={0}
          max={10}
          autoFocus
          inputMode="numeric"
          className="flex-1 min-w-0 h-9 rounded-lg border text-sm font-bold text-center"
          style={style}
          value={text}
          placeholder="0-10"
          onChange={(e) => setText(e.target.value)}
          onBlur={() => (apply(text), setTyping(false))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') apply(text), setTyping(false)
            if (e.key === 'Escape') setTyping(false)
          }}
        />
      ) : (
        <select
          className="flex-1 min-w-0 h-9 rounded-lg border text-xs font-bold px-1"
          style={style}
          value={v == null ? '' : String(v)}
          title={t('Chọn điểm (bấm đúp để gõ số)')}
          onChange={(e) => apply(e.target.value)}
          onDoubleClick={() => (setText(v == null ? '' : String(v)), setTyping(true))}
        >
          <option value="">{t('— Chưa chấm')}</option>
          {Array.from({ length: 11 }, (_, n) => (
            <option key={n} value={n}>
              {n} – {label(n)}
            </option>
          ))}
        </select>
      )}
      <button type="button" className={btn} disabled={v != null && v >= 10} onClick={() => onChange(v == null ? 0 : v + 1)} aria-label="+1">
        <Plus size={14} />
      </button>
    </div>
  )
}
