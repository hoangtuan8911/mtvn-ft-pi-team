// Thang màu chung cho điểm kỹ năng và thái độ (điểm thấp đỏ → cao xanh).
export function scoreColor(v) {
  if (v == null || v === '' || isNaN(Number(v))) return '#9ca3af'
  const t = Number(v)
  return t <= 2 ? '#ef4444' : t <= 4 ? '#f97316' : t <= 6 ? '#ca8a04' : t <= 8 ? '#16a34a' : '#15803d'
}
export function scoreBg(v) {
  if (v == null || v === '' || isNaN(Number(v))) return '#f3f4f6'
  const t = Number(v)
  return t <= 2 ? '#fef2f2' : t <= 4 ? '#fff7ed' : t <= 6 ? '#fefce8' : t <= 8 ? '#f0fdf4' : '#dcfce7'
}
/** Nhãn kỹ năng (5 mức) */
export function skillLabel(v) {
  if (v == null || v === '' || isNaN(Number(v))) return '—'
  const t = Number(v)
  return t <= 2 ? 'Sơ cấp' : t <= 4 ? 'Cần hỗ trợ' : t <= 6 ? 'Remote' : t <= 8 ? 'Độc lập' : 'Chuyên gia'
}
/** Nhãn thái độ (4 mức, như bản cũ) */
export function attLabel(v) {
  if (v == null || v === '' || isNaN(Number(v))) return '—'
  const t = Number(v)
  return t <= 4 ? 'Rất tệ' : t <= 6 ? 'Trung bình' : t <= 8 ? 'Tốt' : 'Rất tốt'
}
export const SCALE_LEGEND = [
  { range: '1–2', label: 'Sơ cấp', v: 1 },
  { range: '3–4', label: 'Cần hỗ trợ', v: 3 },
  { range: '5–6', label: 'Remote', v: 5 },
  { range: '7–8', label: 'Độc lập', v: 7 },
  { range: '9–10', label: 'Chuyên gia', v: 9 },
]
export const fmt1 = (v) => (v == null || isNaN(Number(v)) ? '—' : Number(v).toFixed(1))
