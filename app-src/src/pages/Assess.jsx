import { useMemo, useState } from 'react'
import { ATT_GROUPS } from '../data/defaults'
import ScoreInput from '../components/ScoreInput'
import { useData } from '../state/DataContext'
import { attitudeKey, flattenSkills } from '../lib/skills'

export default function Assess() {
  const { data, sess, canEdit, activeSessionId, setScore, setAttitude } = useData()
  const [member, setMember] = useState(data.members[0] || '')
  const [sbu, setSbu] = useState(Object.keys(data.skills || {})[0] || '')

  const flat = useMemo(() => flattenSkills(data.skills), [data.skills])
  const skillsForSbu = flat.filter((f) => f.sbu === sbu)
  const memScores = data.scores?.[activeSessionId]?.[member] || {}

  if (!sess) {
    return (
      <div className="page">
        <div className="panel warn">Đăng nhập để chấm Session skill (local).</div>
      </div>
    )
  }

  return (
    <div className="page">
      <section className="panel">
        <h2>Session skill</h2>
        <p className="muted">
          Session: <b>{data.sessions?.[0]?.label}</b> · {canEdit ? 'Đang chỉnh được' : 'Chỉ xem'}
        </p>
        <div className="row wrap gap">
          <label>
            Người
            <select value={member} onChange={(e) => setMember(e.target.value)}>
              {data.members.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label>
            SBU
            <select value={sbu} onChange={(e) => setSbu(e.target.value)}>
              {Object.keys(data.skills || {}).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="panel">
        <h3>Skill kỹ thuật — {sbu}</h3>
        <div className="score-list">
          {skillsForSbu.map((sk) => (
            <div key={sk.key} className="score-row">
              <div>
                <div className="title">
                  {sk.lvl} · {sk.cat}
                </div>
                <div className="muted tiny">{sk.item}</div>
              </div>
              <ScoreInput
                value={memScores[sk.key]}
                readOnly={!canEdit}
                onChange={(v) => setScore(activeSessionId, member, sk.key, v)}
              />
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h3>Attitude — Chuyên môn · Giao tiếp · Kỷ luật</h3>
        <p className="muted tiny">0–4 Rất tệ · 5–6 Trung bình · 7–8 Tốt · 9–10 Rất tốt</p>
        {ATT_GROUPS.map((g) => (
          <div key={g.id} className="att-block">
            <div className="att-group-head" style={{ color: g.color, background: g.bg }}>
              {g.label}
            </div>
            {(data.attItems || [])
              .filter((it) => it.group === g.id)
              .map((it) => (
                <div key={it.id} className="score-row">
                  <div>
                    <div className="title">{it.label}</div>
                    <div className="muted tiny">{it.desc}</div>
                  </div>
                  <ScoreInput
                    value={memScores[attitudeKey(it.id)]}
                    readOnly={!canEdit}
                    onChange={(v) => setAttitude(activeSessionId, member, it.id, v)}
                  />
                </div>
              ))}
          </div>
        ))}
      </section>
    </div>
  )
}
