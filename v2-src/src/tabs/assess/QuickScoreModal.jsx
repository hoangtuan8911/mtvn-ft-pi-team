// "Chấm nhanh 1 skill" (mở từ thẻ mỗi người ở Tổng quan): chọn SBU → Level → skill, thấy điểm hiện tại,
// chọn điểm mới, ghi chú ngắn (không bắt buộc). Lưu = một đợt chấm nhỏ đã khóa, giống điểm Check của PDCA:
// chép điểm của đợt mới nhất cho cả đội, chỉ đổi skill đó của người đó → Tổng quan cập nhật ngay, Tiến độ giữ lịch sử.
// Chỉ hiện cho người có quyền Sửa ở Chấm điểm (khóa `assess`) — kiểm tra ở chỗ mở.
// Admin có thêm "+ Thêm skill mới": chọn nhóm có sẵn, gõ tên skill (hiện gợi ý skill có từ khóa giống — searchSkills), không được trùng skill cùng SBU (findSameSkill),
// lưu vào cfg.skills (cây kỹ năng chung, như Cài đặt → Thành viên & kỹ năng) rồi chấm luôn. Người khác để trống.
import { useState } from 'react'
import { Zap, Plus, Check } from 'lucide-react'
import { Modal, Button, Field, Select, TextArea, Input } from '../../ui/ui.jsx'
import { useData } from '../../data/DataContext.jsx'
import { newId, today } from '../../data/ids.js'
import { pdcaScoreSession } from '../../lib/assess.js'
import { findSameSkill, addNewSkill, searchSkills } from '../../lib/settings.js'
import { skillKey } from '../../data/normalize.js'
import { useAuth } from '../../lib/AuthContext.jsx'
import { useNotify } from '../../lib/notify.js'
import { useTeam, scoreOf } from '../../lib/team.js'
import { useT } from '../../i18n/i18n.jsx'
import ScoreInput from './ScoreInput.jsx'

const NEW = '__new__'

export default function QuickScoreModal({ member, onClose }) {
  const t = useT()
  const { data, save } = useData()
  const { who, isAdmin } = useAuth()
  const { notify } = useNotify()
  const team = useTeam()
  const [sbu, setSbu] = useState('')
  const [lvl, setLvl] = useState('')
  const [key, setKey] = useState('')
  const [score, setScore] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [newCat, setNewCat] = useState('')
  const [newName, setNewName] = useState('')
  const [step, setStep] = useState('type') // skill mới: type (đang gõ) → ask (hộp xác nhận) → ok (đã xác nhận, cho chấm)

  const sc = (team.latest && team.scores[team.latest.id]) || {}
  const levels = sbu ? Object.keys(team.skills[sbu] || {}) : []
  const items = team.flat.filter((s) => s.sbu === sbu && s.lvl === lvl)
  const isNew = key === NEW
  const same = isNew ? findSameSkill(team.skills, sbu, newName) : null
  const cats = lvl ? Object.keys(team.skills[sbu]?.[lvl] || {}) : []
  const hints = isNew && newCat ? searchSkills(team.flat, newName, { sbu, lvl, cat: newCat }) : []
  const canNew = isNew && !!newName.trim() && !!newCat && !same
  const skill = isNew ? (canNew && step === 'ok' ? { item: newName.trim(), cat: newCat } : null) : items.find((s) => s.key === key)
  const cur = skill && !isNew ? scoreOf(sc, member, key) : null
  const curNum = cur == null ? null : Number(cur)
  const pickSkill = (k) => {
    setKey(k)
    setStep('type')
    if (k === NEW) return setScore(null)
    const v = scoreOf(sc, member, k)
    setScore(v == null ? null : Number(v)) // bắt đầu từ điểm hiện tại
  }
  const canSave = !!skill && score != null && score !== curNum && !busy

  async function submit() {
    if (!canSave) return
    setBusy(true)
    let k = key
    if (isNew) {
      // thêm vào cây kỹ năng chung trước, rồi chấm skill vừa thêm
      const cfg = data.cfg
      const r = addNewSkill(cfg.skills, cfg.skillCat2, sbu, lvl, skill.cat, skill.item)
      await save('cfg', { ...cfg, skills: r.skills, skillCat2: r.skillCat2 })
      k = skillKey(sbu, lvl, skill.cat, skill.item)
    }
    const id = newId('sess')
    const res = pdcaScoreSession({
      sessions: data.sessions,
      scores: data.scores,
      member,
      changes: { [k]: score },
      label: `Chấm nhanh: ${member} – ${skill.item}`,
      date: today(),
      id,
      note: note.trim(),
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
            <Select value={sbu} onChange={(e) => (setSbu(e.target.value), setLvl(''), setKey(''), setNewCat(''))} options={[{ value: '', label: '—' }, ...team.sbus]} />
          </Field>
          <Field label="Level">
            <Select value={lvl} disabled={!sbu} onChange={(e) => (setLvl(e.target.value), setKey(''), setNewCat(''))} options={[{ value: '', label: '—' }, ...levels]} />
          </Field>
        </div>
        <Field label="Skill">
          <Select
            value={key}
            disabled={!lvl}
            onChange={(e) => pickSkill(e.target.value)}
            options={[
              {
                value: '',
                label: lvl && !items.length ? t('Level này chưa có skill.') : '—',
              },
              ...items.map((s) => ({
                value: s.key,
                label: `${s.cat} · ${s.item}`,
              })),
              ...(isAdmin && lvl ? [{ value: NEW, label: t('+ Thêm skill mới') }] : []),
            ]}
          />
        </Field>
        {isNew && (
          <div className="rounded-lg border border-brand-200 bg-brand-50/50 p-3 space-y-2">
            <Field label={t('Nhóm (Category)')}>
              <Select
                value={newCat}
                onChange={(e) => (setNewCat(e.target.value), setStep('type'))}
                options={[
                  {
                    value: '',
                    label: cats.length ? '—' : t('Level này chưa có nhóm, thêm ở Cài đặt → Thành viên & kỹ năng'),
                  },
                  ...cats,
                ]}
              />
            </Field>
            <Field label={t('Tên skill mới')} hint={t('Gõ tới đâu hiện skill có từ khóa giống tới đó; có sẵn thì chọn, chưa có mới thêm.')}>
              <Input value={newName} disabled={!newCat || step !== 'type'} onChange={(e) => setNewName(e.target.value)} />
            </Field>
            {same && (
              <p className="text-xs text-red-600">
                {t('Trùng skill đã có: {s}', {
                  s: `${same.lvl} · ${same.cat} · ${same.item}`,
                })}
              </p>
            )}
            {hints.length > 0 && step === 'type' && (
              <div className="space-y-1">
                <p className="text-[11px] text-slate-500">{t('Skill có từ khóa giống:')}</p>
                {hints.map((h) => (
                  <button
                    key={h.key}
                    type="button"
                    onClick={() => (setSbu(h.sbu), setLvl(h.lvl), pickSkill(h.key))}
                    className="w-full text-left rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs hover:border-brand-400 hover:bg-brand-50"
                  >
                    <span className="font-medium text-slate-800">{h.item}</span>
                    <span className="block text-[11px] text-slate-400">
                      {h.sbu} · {h.lvl} · {h.cat}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {canNew && step === 'type' && (
              <Button icon={Plus} onClick={() => setStep('ask')}>
                {t('Đây là skill mới')}
              </Button>
            )}
            {canNew && step === 'ask' && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 space-y-2">
                <p className="text-sm font-semibold text-slate-800">{t('Thêm skill mới này?')}</p>
                <p className="text-sm text-slate-800">{newName.trim()}</p>
                <p className="text-xs text-slate-500">
                  {sbu} · {lvl} · {newCat}
                </p>
                <p className="text-[11px] text-slate-500">{t('Skill mới thêm vào cây kỹ năng chung của {sbu}, áp dụng cho cả đội; người chưa chấm để trống.', { sbu })}</p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="primary" icon={Check} onClick={() => setStep('ok')}>
                    {t('Xác nhận thêm skill mới')}
                  </Button>
                  <Button onClick={() => setStep('type')}>{t('Hủy')}</Button>
                </div>
              </div>
            )}
            {canNew && step === 'ok' && (
              <p className="text-xs text-emerald-700">
                {t('Skill mới: {s}. Chấm điểm bên dưới rồi bấm Lưu điểm.', {
                  s: newName.trim(),
                })}{' '}
                <button type="button" className="underline" onClick={() => setStep('type')}>
                  {t('Đổi')}
                </button>
              </p>
            )}
          </div>
        )}
        {skill && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Field label={t('Điểm hiện tại')}>
                {isNew ? <p className="h-9 flex items-center text-sm text-slate-400">{t('Chưa có')}</p> : <ScoreInput value={cur} readOnly />}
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
