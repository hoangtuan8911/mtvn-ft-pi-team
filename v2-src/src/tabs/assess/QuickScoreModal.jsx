// "Chấm nhanh 1 skill" (mở từ thẻ mỗi người ở Tổng quan): tìm skill bằng ô tìm kiếm, hoặc chọn SBU → Level → Category → skill;
// thấy điểm hiện tại, chọn điểm mới, ghi chú ngắn (không bắt buộc). Lưu = một đợt chấm nhỏ đã khóa, giống điểm Check của PDCA:
// chép điểm của đợt mới nhất cho cả đội, chỉ đổi skill đó của người đó → Tổng quan cập nhật ngay, Tiến độ giữ lịch sử.
// Chỉ hiện cho người có quyền Sửa ở Chấm điểm (khóa `assess`) — kiểm tra ở chỗ mở.
// Ô tìm: gõ từ khóa (bỏ hoa/thường, dấu) → lọc skill (đã chọn SBU thì chỉ trong SBU đó), mỗi dòng kèm SBU · Level · Category (searchSkills).
// Admin có thêm "+ Thêm skill mới" (trong Category đã chọn): gõ tên skill (hiện gợi ý skill có từ khóa giống),
// không được trùng skill cùng SBU (findSameSkill), xác nhận rồi mới lưu vào cfg.skills (cây kỹ năng chung) và chấm luôn.
// Người khác để trống.
// Nút chuyển "Kỷ luật": chấm nhanh các mục thái độ nhóm Kỷ luật (khóa attitude||<id>), cùng cách lưu một đợt chấm nhỏ.
// Admin thêm được tiêu chí Kỷ luật mới (giống thêm skill: không trùng tên, xác nhận rồi mới lưu vào cfg.attItems, chấm luôn).
import { useState } from 'react'
import { Zap, Plus, Check, Search } from 'lucide-react'
import { Modal, Button, Field, Select, TextArea, Input, Segmented } from '../../ui/ui.jsx'
import { useData } from '../../data/DataContext.jsx'
import { newId, today } from '../../data/ids.js'
import { pdcaScoreSession } from '../../lib/assess.js'
import { findSameSkill, addNewSkill, searchSkills, findSameAtt, addAttItem } from '../../lib/settings.js'
import { skillKey } from '../../data/normalize.js'
import { useAuth } from '../../lib/AuthContext.jsx'
import { useNotify } from '../../lib/notify.js'
import { useTeam, scoreOf } from '../../lib/team.js'
import { useT } from '../../i18n/i18n.jsx'
import ScoreInput from './ScoreInput.jsx'

const NEW = '__new__'

/** Danh sách skill bấm chọn được, mỗi dòng: tên + SBU · Level · Category. */
function SkillHits({ hits, onPick }) {
  return (
    <div className="space-y-1">
      {hits.map((h) => (
        <button
          key={h.key}
          type="button"
          onClick={() => onPick(h)}
          className="w-full text-left rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs hover:border-brand-400 hover:bg-brand-50"
        >
          <span className="font-medium text-slate-800">{h.item}</span>
          <span className="block text-[11px] text-slate-400">
            {h.sbu} · {h.lvl} · {h.cat}
          </span>
        </button>
      ))}
    </div>
  )
}

export default function QuickScoreModal({ member, onClose }) {
  const t = useT()
  const { data, save } = useData()
  const { who, isAdmin } = useAuth()
  const { notify } = useNotify()
  const team = useTeam()
  const [q, setQ] = useState('')
  const [sbu, setSbu] = useState('')
  const [lvl, setLvl] = useState('')
  const [cat, setCat] = useState('')
  const [key, setKey] = useState('')
  const [score, setScore] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [newName, setNewName] = useState('')
  const [step, setStep] = useState('type') // skill mới: type (đang gõ) → ask (hộp xác nhận) → ok (đã xác nhận, cho chấm)
  const [mode, setMode] = useState('skill') // skill | kl (Kỷ luật)

  const sc = (team.latest && team.scores[team.latest.id]) || {}
  // Kỷ luật: điểm hiện tại và điểm mới của từng mục
  const klItems = team.attItems.filter((a) => a.group === 'kl')
  const klCur = (a) => {
    const v = scoreOf(sc, member, 'attitude||' + a.id)
    return v == null ? null : Number(v)
  }
  const [klNew, setKlNew] = useState(() => Object.fromEntries(klItems.map((a) => [a.id, klCur(a)])))
  const [attAdd, setAttAdd] = useState(false) // đang thêm tiêu chí Kỷ luật mới
  const [attName, setAttName] = useState('')
  const [attStep, setAttStep] = useState('type') // type → ask → ok, giống skill mới
  const [attScore, setAttScore] = useState(null)
  const sameAtt = attAdd ? findSameAtt(team.attItems, 'kl', attName) : null
  const canAtt = attAdd && !!attName.trim() && !sameAtt
  const attReady = canAtt && attStep === 'ok' && attScore != null
  const klChanges = Object.fromEntries(klItems.filter((a) => klNew[a.id] != null && klNew[a.id] !== klCur(a)).map((a) => ['attitude||' + a.id, klNew[a.id]]))
  const levels = sbu ? Object.keys(team.skills[sbu] || {}) : []
  const cats = lvl ? Object.keys(team.skills[sbu]?.[lvl] || {}) : []
  const items = team.flat.filter((s) => s.sbu === sbu && s.lvl === lvl && s.cat === cat)
  const pool = sbu ? team.flat.filter((s) => s.sbu === sbu) : team.flat // đã chọn SBU thì chỉ gợi ý skill của SBU đó
  const found = searchSkills(pool, q, { sbu, lvl, cat }, 8)
  const isNew = key === NEW
  const same = isNew ? findSameSkill(team.skills, sbu, newName) : null
  const hints = isNew ? searchSkills(pool, newName, { sbu, lvl, cat }) : []
  const canNew = isNew && !!newName.trim() && !same
  const skill = isNew ? (canNew && step === 'ok' ? { item: newName.trim(), cat } : null) : items.find((s) => s.key === key)
  const cur = skill && !isNew ? scoreOf(sc, member, key) : null
  const curNum = cur == null ? null : Number(cur)
  const pickSkill = (k) => {
    setKey(k)
    setStep('type')
    if (k === NEW) return setScore(null)
    const v = scoreOf(sc, member, k)
    setScore(v == null ? null : Number(v)) // bắt đầu từ điểm hiện tại
  }
  const pickHit = (h) => (setQ(''), setSbu(h.sbu), setLvl(h.lvl), setCat(h.cat), pickSkill(h.key))
  const canSave =
    mode === 'kl'
      ? (Object.keys(klChanges).length > 0 || attReady) && !(attAdd && attStep === 'ok' && attScore == null) && !busy
      : !!skill && score != null && score !== curNum && !busy

  async function submitKl() {
    const changes = { ...klChanges }
    let added = ''
    if (attReady) {
      // thêm tiêu chí vào bộ mục thái độ chung trước, rồi chấm luôn
      const aid = newId('kl')
      await save('cfg', { ...data.cfg, attItems: addAttItem(data.cfg.attItems, 'kl', attName, aid) })
      changes['attitude||' + aid] = attScore
      added = `${attName.trim()} (mới) → ${attScore}`
    }
    const id = newId('sess')
    const res = pdcaScoreSession({
      sessions: data.sessions,
      scores: data.scores,
      member,
      changes,
      label: `Chấm nhanh: ${member} – Kỷ luật`,
      date: today(),
      id,
      note: note.trim(),
    })
    await save('sessions', res.sessions)
    await save('scores', res.scores)
    const what = klItems
      .filter((a) => klChanges['attitude||' + a.id] != null)
      .map((a) => `${a.label} ${klCur(a) ?? '—'} → ${klNew[a.id]}`)
      .concat(added ? [added] : [])
      .join(', ')
    notify('assess', 'assess', 'Assess cập nhật', `${who} đã chấm nhanh Kỷ luật ${member}: ${what}`)
    onClose(true)
  }

  async function submit() {
    if (!canSave) return
    setBusy(true)
    if (mode === 'kl') return submitKl()
    let k = key
    if (isNew) {
      // thêm vào cây kỹ năng chung trước, rồi chấm skill vừa thêm
      const cfg = data.cfg
      const r = addNewSkill(cfg.skills, cfg.skillCat2, sbu, lvl, cat, skill.item)
      await save('cfg', { ...cfg, skills: r.skills, skillCat2: r.skillCat2 })
      k = skillKey(sbu, lvl, cat, skill.item)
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
      title={(mode === 'kl' ? t('Chấm nhanh Kỷ luật') : t('Chấm nhanh 1 skill')) + ' · ' + member}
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
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'skill', label: 'Skill' },
            { value: 'kl', label: t('Kỷ luật') },
          ]}
        />
        {mode === 'kl' ? (
          <>
            {klItems.map((a) => (
              <div key={a.id} className="rounded-lg border border-slate-200 p-2.5">
                <div className="text-sm font-medium text-slate-800">{a.label}</div>
                {a.desc && <div className="text-xs text-slate-400 mb-1.5">{a.desc}</div>}
                <div className="grid grid-cols-2 gap-2">
                  <Field label={t('Điểm hiện tại')}>
                    <ScoreInput att value={klCur(a)} readOnly />
                  </Field>
                  <Field label={t('Điểm mới')}>
                    <ScoreInput att value={klNew[a.id]} onChange={(v) => setKlNew({ ...klNew, [a.id]: v })} />
                  </Field>
                </div>
              </div>
            ))}
            {isAdmin && !attAdd && (
              <Button icon={Plus} onClick={() => setAttAdd(true)}>
                {t('Thêm tiêu chí Kỷ luật mới')}
              </Button>
            )}
            {attAdd && (
              <div className="rounded-lg border border-brand-200 bg-brand-50/50 p-3 space-y-2">
                <Field label={t('Tên tiêu chí mới')}>
                  <Input value={attName} disabled={attStep !== 'type'} placeholder={t('vd: Giữ gìn dụng cụ')} onChange={(e) => setAttName(e.target.value)} />
                </Field>
                {sameAtt && <p className="text-xs text-red-600">{t('Trùng tiêu chí đã có: {s}', { s: sameAtt.label })}</p>}
                {attStep === 'type' && (
                  <div className="flex flex-wrap gap-2">
                    {canAtt && (
                      <Button icon={Plus} onClick={() => setAttStep('ask')}>
                        {t('Đây là tiêu chí mới')}
                      </Button>
                    )}
                    <Button onClick={() => (setAttAdd(false), setAttName(''))}>{t('Hủy')}</Button>
                  </div>
                )}
                {canAtt && attStep === 'ask' && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 space-y-2">
                    <p className="text-sm font-semibold text-slate-800">{t('Thêm tiêu chí Kỷ luật này?')}</p>
                    <p className="text-sm text-slate-800">{attName.trim()}</p>
                    <p className="text-[11px] text-slate-500">{t('Tiêu chí mới thêm vào nhóm Kỷ luật chung, áp dụng cho cả đội; người chưa chấm để trống.')}</p>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="primary" icon={Check} onClick={() => setAttStep('ok')}>
                        {t('Xác nhận thêm tiêu chí mới')}
                      </Button>
                      <Button onClick={() => setAttStep('type')}>{t('Hủy')}</Button>
                    </div>
                  </div>
                )}
                {canAtt && attStep === 'ok' && (
                  <>
                    <p className="text-xs text-emerald-700">
                      {t('Tiêu chí mới: {s}. Chấm điểm rồi bấm Lưu điểm.', { s: attName.trim() })}{' '}
                      <button type="button" className="underline" onClick={() => setAttStep('type')}>
                        {t('Đổi')}
                      </button>
                    </p>
                    <Field label={t('Điểm mới')}>
                      <ScoreInput att value={attScore} onChange={setAttScore} />
                    </Field>
                  </>
                )}
              </div>
            )}
            <Field label={t('Ghi chú (không bắt buộc)')}>
              <TextArea value={note} placeholder={t('vd: đến trễ 2 lần trong tuần')} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <p className="text-[11px] text-slate-400">{t('Lưu thành một đợt chấm mới; chỉ đổi mục Kỷ luật đã chỉnh, điểm khác giữ nguyên.')}</p>
          </>
        ) : (
          <>
            <Field label={t('Tìm skill')}>
              <div className="relative">
                <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input className="pl-8" value={q} placeholder={t('Gõ từ khóa, vd: băng tải')} onChange={(e) => setQ(e.target.value)} />
              </div>
            </Field>
            {q.trim() && (found.length ? <SkillHits hits={found} onPick={pickHit} /> : <p className="text-xs text-slate-500">{t('Không thấy skill nào có từ khóa này.')}</p>)}

            <div className="grid grid-cols-2 gap-2">
              <Field label="SBU">
                <Select value={sbu} onChange={(e) => (setSbu(e.target.value), setLvl(''), setCat(''), setKey(''))} options={[{ value: '', label: '—' }, ...team.sbus]} />
              </Field>
              <Field label="Level">
                <Select value={lvl} disabled={!sbu} onChange={(e) => (setLvl(e.target.value), setCat(''), setKey(''))} options={[{ value: '', label: '—' }, ...levels]} />
              </Field>
            </div>
            <Field label="Category">
              <Select
                value={cat}
                disabled={!lvl}
                onChange={(e) => (setCat(e.target.value), setKey(''))}
                options={[{ value: '', label: lvl && !cats.length ? t('Level này chưa có nhóm, thêm ở Cài đặt → Thành viên & kỹ năng') : '—' }, ...cats]}
              />
            </Field>
            <Field label="Skill">
              <Select
                value={key}
                disabled={!cat}
                onChange={(e) => pickSkill(e.target.value)}
                options={[
                  { value: '', label: cat && !items.length ? t('Level này chưa có skill.') : '—' },
                  ...items.map((s) => ({ value: s.key, label: s.item })),
                  ...(isAdmin && cat ? [{ value: NEW, label: t('+ Thêm skill mới') }] : []),
                ]}
              />
            </Field>
            {isNew && (
              <div className="rounded-lg border border-brand-200 bg-brand-50/50 p-3 space-y-2">
                <Field label={t('Tên skill mới')} hint={t('Gõ tới đâu hiện skill có từ khóa giống tới đó; có sẵn thì chọn, chưa có mới thêm.')}>
                  <Input value={newName} disabled={step !== 'type'} onChange={(e) => setNewName(e.target.value)} />
                </Field>
                {same && <p className="text-xs text-red-600">{t('Trùng skill đã có: {s}', { s: `${same.lvl} · ${same.cat} · ${same.item}` })}</p>}
                {hints.length > 0 && step === 'type' && (
                  <>
                    <p className="text-[11px] text-slate-500">{t('Skill có từ khóa giống:')}</p>
                    <SkillHits hits={hints} onPick={pickHit} />
                  </>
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
                      {sbu} · {lvl} · {cat}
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
                    {t('Skill mới: {s}. Chấm điểm bên dưới rồi bấm Lưu điểm.', { s: newName.trim() })}{' '}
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
          </>
        )}
      </div>
    </Modal>
  )
}
