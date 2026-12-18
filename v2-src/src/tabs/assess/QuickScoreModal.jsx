// "Chấm nhanh 1 skill" (mở từ thẻ mỗi người ở Tổng quan): chọn SBU → Level → skill, thấy điểm hiện tại,
// chọn điểm mới, ghi chú ngắn (không bắt buộc). Lưu = một đợt chấm nhỏ đã khóa, giống điểm Check của PDCA:
// chép điểm của đợt mới nhất cho cả đội, chỉ đổi skill đó của người đó → Tổng quan cập nhật ngay, Tiến độ giữ lịch sử.
// Chỉ hiện cho người có quyền Sửa ở Chấm điểm (khóa `assess`) — kiểm tra ở chỗ mở.
import { useState } from 'react'
import { Zap } from 'lucide-react'
import { Modal, Button, Field, Select, TextArea } from '../../ui/ui.jsx'
import { useData } from '../../data/DataContext.jsx'
import { newId, today } from '../../data/ids.js'
import { pdcaScoreSession } from '../../lib/assess.js'
import { useAuth } from '../../lib/AuthContext.jsx'
import { useNotify } from '../../lib/notify.js'
import { useTeam, scoreOf } from '../../lib/team.js'
import { useT } from '../../i18n/i18n.jsx'
import ScoreInput from './ScoreInput.jsx'

export default function QuickScoreModal({ member, onClose }) {
  const t = useT()
  const { data, save } = useData()
  const { who } = useAuth()
  const { notify } = useNotify()
  const team = useTeam()
  const [sbu, setSbu] = useState('')
  const [lvl, setLvl] = useState('')
  const [key, setKey] = useState('')
  const [score, setScore] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const sc = (team.latest && team.scores[team.latest.id]) || {}
  const levels = sbu ? Object.keys(team.skills[sbu] || {}) : []
  const items = team.flat.filter((s) => s.sbu === sbu && s.lvl === lvl)
  const skill = items.find((s) => s.key === key)
  const cur = skill ? scoreOf(sc, member, key) : null
  const curNum = cur == null ? null : Number(cur)
  const pickSkill = (k) => {
    setKey(k)
    const v = scoreOf(sc, member, k)
    setScore(v == null ? null : Number(v)) // bắt đầu từ điểm hiện tại
  }
  const canSave = !!skill && score != null && score !== curNum && !busy

  async function submit() {
    if (!canSave) return
    setBusy(true)
    const id = newId('sess')
    const res = pdcaScoreSession({
      sessions: data.sessions, scores: data.scores, member, changes: { [key]: score },
      label: `Chấm nhanh: ${member} – ${skill.item}`, date: today(), id, note: note.trim(),
    })
    await save('sessions', res.sessions)
    await save('scores', res.scores)
    notify('assess', 'assess', 'Assess cập nhật', `${who} đã chấm nhanh ${member}: ${skill.item} ${curNum ?? '—'} → ${score}`)
    onClose(true)
  }

  return (
    <Modal
      open
      onClose={() => onClose(false)}
      title={t('Chấm nhanh 1 skill') + ' · ' + member}
      footer={
        <>
          <Button onClick={() => onClose(false)}>{t('Hủy')}</Button>
          <Button variant="primary" icon={Zap} disabled={!canSave} onClick={submit}>
            {t('Lưu điểm')}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <Field label="SBU">
            <Select value={sbu} onChange={(e) => (setSbu(e.target.value), setLvl(''), setKey(''))} options={[{ value: '', label: '—' }, ...team.sbus]} />
          </Field>
          <Field label="Level">
            <Select value={lvl} disabled={!sbu} onChange={(e) => (setLvl(e.target.value), setKey(''))} options={[{ value: '', label: '—' }, ...levels]} />
          </Field>
        </div>
        <Field label="Skill">
          <Select
            value={key}
            disabled={!lvl}
            onChange={(e) => pickSkill(e.target.value)}
            options={[{ value: '', label: lvl && !items.length ? t('Level này chưa có skill.') : '—' }, ...items.map((s) => ({ value: s.key, label: `${s.cat} · ${s.item}` }))]}
          />
        </Field>
        {skill && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Field label={t('Điểm hiện tại')}>
                <ScoreInput value={cur} readOnly />
              </Field>
              <Field label={t('Điểm mới')}>
                <ScoreInput value={score} onChange={setScore} />
              </Field>
            </div>
            <Field label={t('Ghi chú (không bắt buộc)')}>
              <TextArea value={note} placeholder={t('vd: xử lý tốt lỗi X-ray tại khách hàng A')} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <p className="text-[11px] text-slate-400">{t('Lưu thành một đợt chấm mới; điểm các skill khác và của người khác giữ nguyên.')}</p>
          </>
        )}
      </div>
    </Modal>
  )
}
