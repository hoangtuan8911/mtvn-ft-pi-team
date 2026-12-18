import { useEffect, useState } from 'react'

function vnNow() {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  })
  const o = {}
  fmt.formatToParts(new Date()).forEach((p) => p.type !== 'literal' && (o[p.type] = p.value))
  return { date: `${o.day}-${o.month}-${o.year}`, time: `${o.hour}:${o.minute}` }
}

/** Đồng hồ nhỏ góc phải (giờ Việt Nam). */
export default function Clock() {
  const [now, setNow] = useState(vnNow)
  useEffect(() => {
    const id = setInterval(() => setNow(vnNow()), 15000)
    return () => clearInterval(id)
  }, [])
  return (
    <div className="hidden sm:flex flex-col items-end leading-tight text-right">
      <span className="text-sm font-semibold text-slate-800 tabular-nums">{now.time}</span>
      <span className="text-[11px] text-slate-500 tabular-nums">{now.date}</span>
    </div>
  )
}
