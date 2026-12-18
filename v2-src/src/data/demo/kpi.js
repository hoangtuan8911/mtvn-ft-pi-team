// Dữ liệu mẫu tab KPI: 4 KPI năm 2026 (tổng trọng số 90% để thấy cảnh báo), 1 KPI "thấp hơn = tốt", 1 KPI năm 2025.
import { DEFAULT_MEMBERS } from '../normalize.js'

export default function () {
  // Số liệu giả cố định: base theo người + dao động theo tháng
  const fill = (base, spread, months, round = 0) => {
    const o = {}
    months.forEach((m) => {
      o[m] = {}
      DEFAULT_MEMBERS.forEach((p, i) => {
        const v = base + ((i * 7 + m * 3) % 5) * spread - spread * 2
        o[m][p] = Number(v.toFixed(round))
      })
    })
    return o
  }
  const scoreFrom = (months, target, higher) => {
    const o = {}
    Object.keys(months).forEach((m) => {
      o[m] = {}
      Object.entries(months[m]).forEach(([p, a]) => {
        const r = higher ? a / target : target / Math.max(a, 0.0001)
        o[m][p] = Math.max(0, Math.min(10, Math.round(r * 100) / 10))
      })
    })
    return o
  }
  const util = fill(85, 6, [9, 10, 11, 12])
  const ftfr = fill(90, 3, [10, 11, 12])
  const resp = fill(6, 1.5, [10, 11, 12], 1)
  const pm = fill(8, 2, [11, 12])
  return {
    kpis: [
      {
        id: 'kpi_demo_1', name: 'Machine Utilization', target: 90, unit: '%', period: 'month', higher: true, weight: 30, year: 2026,
        months: util, scores: scoreFrom(util, 90, true), batchNotes: { 11: 'Tháng 11 thiếu người do nghỉ phép' }, createdAt: '2026-09-01',
      },
      {
        id: 'kpi_demo_2', name: 'First Time Fix Rate', target: 95, unit: '%', period: 'month', higher: true, weight: 30, year: 2026,
        months: ftfr, scores: scoreFrom(ftfr, 95, true), batchNotes: {}, createdAt: '2026-10-01',
      },
      {
        id: 'kpi_demo_3', name: 'Thời gian phản hồi', target: 4, unit: 'giờ', period: 'month', higher: false, weight: 20, year: 2026,
        months: resp, scores: scoreFrom(resp, 4, false), batchNotes: {}, createdAt: '2026-10-01',
      },
      {
        id: 'kpi_demo_4', name: 'Số job PM hoàn thành', target: 10, unit: 'job', period: 'quarter', higher: true, weight: 10, year: 2026,
        months: pm, scores: {}, batchNotes: {}, createdAt: '2026-11-01',
      },
      {
        id: 'kpi_demo_5', name: 'Training hours', target: 8, unit: 'giờ', period: 'quarter', higher: true, weight: 100, year: 2025,
        months: {}, scores: {}, batchNotes: {}, createdAt: '2025-01-05',
      },
    ],
  }
}
