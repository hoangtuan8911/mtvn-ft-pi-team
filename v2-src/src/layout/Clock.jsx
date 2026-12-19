import { useEffect, useState } from 'react'
import { useLang } from '../i18n/i18n.jsx'

function vnNow() {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  })
  const o = {}
  fmt.formatToParts(new Date()).forEach((p) => p.type !== 'literal' && (o[p.type] = p.value))
  return o
}

function useNow(ms) {
  const [now, setNow] = useState(vnNow)
  useEffect(() => {
    const id = setInterval(() => setNow(vnNow()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

/** Đồng hồ nhỏ góc phải (giờ Việt Nam). */
export default function Clock() {
  const o = useNow(15000)
  return (
    <div className="hidden sm:flex flex-col items-end leading-tight text-right">
      <span className="text-sm font-semibold text-slate-800 tabular-nums">{`${o.hour}:${o.minute}`}</span>
      <span className="text-[11px] text-slate-500 tabular-nums">{`${o.day}-${o.month}-${o.year}`}</span>
    </div>
  )
}

/** Ngày giờ trên điện thoại, cạnh nhãn Cloud (giờ Việt Nam, chạy từng giây). */
export function PhoneClock() {
  const { t } = useLang()
  const o = useNow(1000)
  return (
    <div className="sm:hidden text-right leading-tight text-[11px] text-slate-600 tabular-nums">
      <div>
        {t('Ngày')}: <b className="text-slate-800">{`${o.day}/${o.month}/${o.year}`}</b>
      </div>
      <div>
        {t('Giờ')}: <b className="text-slate-800">{`${o.hour}:${o.minute}:${o.second}`}</b>
      </div>
    </div>
  )
}
