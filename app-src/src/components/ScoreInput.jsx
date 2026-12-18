export default function ScoreInput({ value, onChange, readOnly }) {
  const v = value == null || value === '' ? '' : String(value)
  return (
    <select
      className="score-select"
      value={v}
      disabled={readOnly}
      onChange={(e) => {
        const n = e.target.value
        onChange(n === '' ? null : Number(n))
      }}
    >
      <option value="">—</option>
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
        <option key={n} value={n}>
          {n}
        </option>
      ))}
    </select>
  )
}
