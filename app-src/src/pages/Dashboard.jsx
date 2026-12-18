import { ATT_GROUPS } from '../data/defaults'
import { useData } from '../state/DataContext'
import { attitudeKey, avg, flattenSkills, scoreColor, scoreLabel } from '../lib/skills'

export default function Dashboard() {
  const { data, activeSessionId } = useData()
  const sessionScores = data.scores?.[activeSessionId] || {}
  const flat = flattenSkills(data.skills)
  const sbus = Object.keys(data.skills || {})

  return (
    <div className="page">
      <section className="panel">
        <h2>Skills / SBU</h2>
        <p className="muted">Điểm trung bình theo SBU (session mới nhất)</p>
        <div className="grid cards">
          {data.members.map((name) => {
            const mem = sessionScores[name] || {}
            const sbuAvgs = sbus.map((sbu) => {
              const keys = flat.filter((f) => f.sbu === sbu).map((f) => f.key)
              return { sbu, avg: avg(keys.map((k) => mem[k])) }
            })
            const overall = avg(sbuAvgs.map((x) => x.avg).filter((x) => x != null))
            return (
              <article key={name} className="card">
                <div className="card-head">
                  <strong>{name}</strong>
                  <span style={{ color: scoreColor(overall) }}>{overall == null ? '—' : overall.toFixed(1)}</span>
                </div>
                <div className="muted tiny">{scoreLabel(overall)}</div>
                <ul className="kv">
                  {sbuAvgs.map((row) => (
                    <li key={row.sbu}>
                      <span>{row.sbu}</span>
                      <b style={{ color: scoreColor(row.avg) }}>{row.avg == null ? '—' : row.avg.toFixed(1)}</b>
                    </li>
                  ))}
                </ul>
              </article>
            )
          })}
        </div>
      </section>

      <section className="panel">
        <h2>💚 Attitude chi tiết (CM · GT · KL)</h2>
        <p className="muted">10 tiêu chí chia 3 nhóm — dữ liệu local</p>
        <div className="grid cards">
          {data.members.map((name) => {
            const mem = sessionScores[name] || {}
            const attVals = (data.attItems || []).map((it) => mem[attitudeKey(it.id)])
            const overall = avg(attVals)
            return (
              <article key={name} className="card att">
                <div className="card-head">
                  <strong>{name}</strong>
                  <span style={{ color: scoreColor(overall) }}>{overall == null ? '—' : overall.toFixed(1)}</span>
                </div>
                <div className="muted tiny">{scoreLabel(overall)}</div>
                {ATT_GROUPS.map((g) => {
                  const items = (data.attItems || []).filter((it) => it.group === g.id)
                  const gAvg = avg(items.map((it) => mem[attitudeKey(it.id)]))
                  return (
                    <div key={g.id} className="att-group">
                      <div className="att-group-head" style={{ color: g.color, background: g.bg }}>
                        <span>{g.label}</span>
                        <b style={{ color: scoreColor(gAvg) }}>{gAvg == null ? '—' : gAvg.toFixed(1)}</b>
                      </div>
                      <ul className="kv">
                        {items.map((it) => {
                          const v = mem[attitudeKey(it.id)]
                          return (
                            <li key={it.id}>
                              <span>{it.label}</span>
                              <b style={{ color: scoreColor(v) }}>{v == null || v === '' ? '—' : Number(v).toFixed(1)}</b>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  )
                })}
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
