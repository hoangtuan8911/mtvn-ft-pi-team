// Biểu đồ radar tự vẽ bằng SVG (bản cũ dùng cách này để hiển thị ổn trên điện thoại).
import { useEffect, useRef, useState } from 'react'

export default function RadarChart({ data, people, colors, angleKey, height = 420, maxVal = 10 }) {
  const box = useRef(null)
  const [width, setWidth] = useState(640)
  useEffect(() => {
    const el = box.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => setWidth(Math.max(280, el.clientWidth || 640)))
    ro.observe(el)
    setWidth(Math.max(280, el.clientWidth || 640))
    return () => ro.disconnect()
  }, [])
  const narrow = width < 520
  const legendW = narrow ? 0 : 110
  const h0 = narrow ? Math.min(height, width) + 10 : height
  const chartW = Math.max(220, width - legendW)
  const cx = legendW + chartW / 2
  const short = (s) => (narrow && s.length > 14 ? s.slice(0, 13) + '…' : s)
  const n = data.length
  const ang = (i, k = n) => -Math.PI / 2 + (Math.PI * 2 * i) / Math.max(k, 1)
  // Chừa chỗ cho nhãn hai bên để nhãn không bị cắt khi màn hẹp
  const charW = narrow ? 5.6 : 6.8
  const fitR = Math.min(...data.map((row, i) => chartW / 2 - 24 - Math.abs(Math.cos(ang(i))) * short(String(row[angleKey] ?? '')).length * charW), Infinity)
  const R = Math.max(48, Math.min((Math.min(chartW, h0) - 28) / 2 - (narrow ? 34 : 44), fitR))
  const h = narrow ? Math.min(h0, 2 * R + 76) : h0 // màn hẹp: bỏ khoảng trống thừa trên/dưới
  const cy = h / 2
  const pt = (i, val) => {
    const r = (Math.max(0, Math.min(maxVal, Number(val) || 0)) / maxVal) * R
    return [cx + Math.cos(ang(i)) * r, cy + Math.sin(ang(i)) * r]
  }
  return (
    <div ref={box} className="w-full overflow-hidden">
      <svg width={width} height={h} viewBox={`0 0 ${width} ${h}`} role="img">
        {[2, 4, 6, 8, 10].map((rv) => {
          const rr = (rv / maxVal) * R
          const k = Math.max(n, 3)
          const pts = Array.from({ length: k }, (_, i) => `${cx + Math.cos(ang(i, k)) * rr},${cy + Math.sin(ang(i, k)) * rr}`).join(' ')
          return <polygon key={rv} points={pts} fill="none" stroke="#e2e8f0" />
        })}
        {data.map((_, i) => {
          const p = pt(i, maxVal)
          return <line key={i} x1={cx} y1={cy} x2={p[0]} y2={p[1]} stroke="#e2e8f0" />
        })}
        {people.map((person, ti) => {
          const col = colors[ti % colors.length]
          return (
            <g key={person}>
              <polygon points={data.map((row, i) => pt(i, row[person]).join(',')).join(' ')} fill={col} fillOpacity={0.1} stroke={col} strokeWidth={2.2} />
              {data.map((row, i) => {
                const p = pt(i, row[person])
                return <circle key={i} cx={p[0]} cy={p[1]} r={3.2} fill={col} stroke="#fff" />
              })}
            </g>
          )
        })}
        {data.map((row, i) => {
          const r = R + 18
          const x = cx + Math.cos(ang(i)) * r
          const y = cy + Math.sin(ang(i)) * r
          return (
            <text key={i} x={x} y={y} textAnchor={Math.abs(x - cx) < 8 ? 'middle' : x > cx ? 'start' : 'end'} dominantBaseline="middle" fontSize={narrow ? 10 : 12} fill="#334155">
              {short(String(row[angleKey] ?? ''))}
            </text>
          )
        })}
        {!narrow &&
          people.map((person, ti) => (
            <g key={person} transform={`translate(6, ${h / 2 - people.length * 10 + ti * 20})`}>
              <rect width={10} height={10} rx={2} fill={colors[ti % colors.length]} />
              <text x={16} y={9} fontSize={11} fill="#334155">
                {person}
              </text>
            </g>
          ))}
      </svg>
      {narrow && (
        <div className="flex flex-wrap gap-x-3 gap-y-1 justify-center text-[11px] text-slate-600">
          {people.map((p, i) => (
            <span key={p} className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: colors[i % colors.length] }} />
              {p}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
