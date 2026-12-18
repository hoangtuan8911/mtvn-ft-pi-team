// Tab Chấm điểm (Assess): chấm điểm kỹ năng + thái độ cho từng người theo đợt, và tab con Quan sát Team.
// Dữ liệu: sessions, scores, cfg (members, skills, skillCat2, attItems), quan_sat, actions (chỉ để xuất Excel).
// Quyền: 'assess' = tạo đợt, chấm, lưu & khóa, xóa đợt chưa khóa. Xuất / nhập Excel toàn bộ: chỉ admin (như bản cũ).
// Cách chấm (giữ như bản cũ): điểm nằm ở bản nháp đến khi bấm "Lưu & khóa" từng người hoặc cả đợt.
// Người / đợt đã khóa thì chỉ xem; đợt đã khóa không hiện ở đây (xem ở Tổng quan / Tiến độ).
import { useState } from 'react'
import { ClipboardCheck, Eye, Plus, Trash2, Save, Lock, HeartHandshake, CircleDot, Search } from 'lucide-react'
import { Card, Button, Segmented, Empty, Select, Input, ViewOnlyNote, useFlash, FlashText, cx, ChipRow } from '../ui/ui.jsx'
import { filterBySearch } from '../lib/settings.js'
import { useData } from '../data/DataContext.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { useNotify } from '../lib/notify.js'
import { useTeam, filterSkills, scoreOf } from '../lib/team.js'
import { AUTO_ATT, attScores } from '../lib/attAuto.js'
import { scoreColor, scoreBg, SCALE_LEGEND, fmt1 } from '../lib/scores.js'
import { sbuColor, ATT_GROUPS } from '../data/normalize.js'
import { newId } from '../data/ids.js'
import {
  sessLocked, memLocked, sessMembers, createSession, saveMember, saveAll, deleteSession, setDraftScore,
  importForSession, importAll, mergeSkills, prevSession, scoreChanged,
} from '../lib/assess.js'
import { useT } from '../i18n/i18n.jsx'
import TeamFilters, { EMPTY_FILTER } from './TeamFilters.jsx'
import ScoreInput from './assess/ScoreInput.jsx'
import NewSessionModal from './assess/NewSessionModal.jsx'
import QuanSat from './assess/QuanSat.jsx'
import { ExportButton, ImportButton, readSheets } from './assess/ExcelTools.jsx'

const LEVEL_BG = { Basic: '#dbeafe', Advance: '#ede9fe', Expert: '#fef3c7' }
const GROUP_STYLE = { cm: ['#2563eb', '#eff6ff'], gt: ['#7c3aed', '#f5f3ff'], kl: ['#ea580c', '#fff7ed'] }
const ATT_LEGEND = [['0–4', 'Rất tệ', 3], ['5–6', 'Trung bình', 5], ['7–8', 'Tốt', 7], ['9–10', 'Rất tốt', 9]]
const clone = (o) => JSON.parse(JSON.stringify(o || {}))
const addMembers = (list, more) => [...list, ...more.filter((m) => !list.includes(m))]

export default function Assess() {
  const t = useT()
  const { can } = useAuth()
  const team = useTeam()
  const canEdit = can('assess')
  const [sub, setSub] = useState('session')
  return (
    <div className="space-y-3">
      <ViewOnlyNote show={!canEdit}>{t('Chế độ xem — cần quyền Sửa Assess để tạo đợt và nhập điểm')}</ViewOnlyNote>
      <div>
        <Segmented
          value={sub}
          onChange={setSub}
          options={[
            { value: 'session', label: t('Chấm điểm kỹ năng'), icon: ClipboardCheck },
            { value: 'quanSat', label: t('Quan sát Team'), icon: Eye },
          ]}
        />
      </div>
      {sub === 'quanSat' ? <QuanSat members={team.members} canEdit={canEdit} /> : <SessionScoring team={team} canEdit={canEdit} />}
    </div>
  )
}

function Legend({ items }) {
  const t = useT()
  return (
    <div className="flex flex-wrap gap-1 text-[11px]">
      {items.map(([range, label, v]) => (
        <span key={range} className="px-1.5 py-0.5 rounded font-medium" style={{ color: scoreColor(v), background: scoreBg(v) }}>
          {range} {t(label)}
        </span>
      ))}
    </div>
  )
}

function SessionScoring({ team, canEdit }) {
  const t = useT()
  const { data, save, backupFirst } = useData()
  const { isAdmin, who } = useAuth()
  const { notify } = useNotify()
  const [msg, flash] = useFlash()
  const [selId, setSelId] = useState(null)
  const [draft, setDraft] = useState(null) // { id, values: {tên: {khóa: điểm}}, dirty: {tên: true} }
  const [member, setMember] = useState(null)
  const [f, setF] = useState(() => ({ ...EMPTY_FILTER, sbu: team.sbus.slice(0, 1) }))
  const [q, setQ] = useState('') // ô Tìm skill: lọc thêm trong các skill đang hiện theo bộ lọc
  const [showNew, setShowNew] = useState(false)
  const [busy, setBusy] = useState(false)

  // Đợt còn mở (chưa khóa); mặc định đợt mới nhất
  const open = team.sessions.filter((s) => !sessLocked(s))
  const cur = open.find((s) => s.id === selId) || open[open.length - 1] || null
  // Bản nháp của đợt đang chọn; chưa sửa gì thì lấy từ điểm đã lưu
  const d = draft && cur && draft.id === cur.id ? draft : { id: cur && cur.id, values: clone(cur && team.scores[cur.id]), dirty: {} }
  const members = sessMembers(cur, team.members)
  const mem = members.includes(member) ? member : members[0]
  const readOnly = !canEdit || memLocked(cur, mem)
  const dirtyCount = Object.keys(d.dirty).length
  // Điểm cũ = điểm của người này ở đợt có điểm ngay trước đợt đang chấm; ô nào khác điểm cũ thì hiện "cũ: x"
  const prev = cur && prevSession(team.sessions, team.scores, cur.id)
  const oldOf = (key) => {
    if (!prev) return undefined
    const o = scoreOf(team.scores[prev.id], mem, key)
    return scoreChanged(o, scoreOf(d.values, mem, key)) ? o : undefined
  }
  const lockedCount = team.sessions.length - open.length

  const persist = async (res) => {
    await save('sessions', res.sessions)
    await save('scores', res.scores)
  }
  const reset = (id) => {
    setSelId(id)
    setDraft(null)
    setMember(null)
  }
  const pickSession = (id) => {
    if (dirtyCount && !window.confirm(t('Có điểm chưa lưu. Bỏ các thay đổi này?'))) return
    reset(id)
  }
  const autoOf = mem ? attScores(d.values, mem, [], team.flat) : {}
  const change = (key, v) => setDraft({ ...d, values: setDraftScore(d.values, mem, key, v), dirty: { ...d.dirty, [mem]: true } })

  const onSaveOne = async () => {
    await persist(saveMember({ sessions: data.sessions, scores: data.scores, sessId: cur.id, member: mem, draft: d.values[mem] }))
    const dirty = { ...d.dirty }
    delete dirty[mem]
    setDraft({ ...d, dirty })
    notify('assess', 'assess', 'Assess cập nhật', `${who} đã lưu & khóa điểm Assess (${mem})`)
    flash(t('Đã lưu & khóa {name}', { name: mem }))
  }
  const onSaveAll = async () => {
    const q = t('Lưu và khóa cả đợt "{label}"? Sau khi khóa không sửa được nữa, muốn chấm lại phải tạo đợt mới.', { label: cur.label || cur.id })
    if (!window.confirm(q)) return
    await persist(saveAll({ sessions: data.sessions, scores: data.scores, sessId: cur.id, members, draft: d.values }))
    reset(null)
    notify('assess', 'assess', 'Assess cập nhật', `${who} đã lưu & khóa cả session Assess`)
    flash(t('Đã lưu & khóa cả đợt'))
  }
  const onDelete = async () => {
    if (!window.confirm(t('Xóa đợt này? Điểm số trong đợt cũng sẽ bị xóa.'))) return
    await persist(deleteSession({ sessions: data.sessions, scores: data.scores, id: cur.id }))
    reset(null)
    // Giữ đúng thông báo bản cũ (hàm xóa dùng chung với tab Tiến độ)
    notify('progress', 'progress', 'Progress · Xóa session', `${who} đã xóa một session trên Progress`)
    flash(t('Đã xóa đợt'))
  }

  const saveCfg = (patch) => save('cfg', { ...data.cfg, ...patch })

  const onCreate = async ({ form, picked, file }) => {
    let imported = null
    if (file) {
      setBusy(true)
      try {
        imported = importForSession(await readSheets(file), team.attItems)
      } catch {}
      setBusy(false)
      if (!imported) flash(t('Không đọc được điểm trong file — đã tạo đợt trống.'))
      imported ||= { members: [], skills: {}, cat2: {}, scores: {} }
    }
    const id = newId('sess')
    await persist(createSession({ sessions: data.sessions, scores: data.scores, form, members: team.members, picked, imported, id }))
    // Skill / người mới trong file → thêm vào cấu hình (không xóa gì)
    if (imported && imported.members.length) {
      await saveCfg({
        skills: mergeSkills(data.cfg.skills, imported.skills),
        skillCat2: { ...data.cfg.skillCat2, ...imported.cat2 },
        members: addMembers(data.cfg.members, imported.members),
      })
      flash(t('Đã tạo đợt và nhập điểm cho {n} người', { n: imported.members.length }))
    } else if (!file) flash(t('Đã tạo đợt, điểm hiện tại đã điền sẵn'))
    reset(id)
    setShowNew(false)
    return true
  }

  const onImportAll = async (sheets) => {
    if (!window.confirm(t('Nhập điểm từ file? Cấu trúc kỹ năng sẽ được thay bằng cấu trúc trong file.'))) return
    if (!(await backupFirst('assess-import')).ok) return flash(t('Không sao lưu được lên cloud nên đã dừng để an toàn. Kiểm tra mạng rồi thử lại.'))
    const res = importAll({ sheets, sessions: data.sessions, scores: data.scores, attItems: team.attItems })
    if (!res.count) return flash(t('Không có sheet điểm nào trong file.'))
    await persist(res)
    await saveCfg({
      ...(res.skills ? { skills: res.skills, skillCat2: res.cat2 } : {}),
      members: addMembers(data.cfg.members, res.newMembers),
    })
    reset(res.lastId)
    flash(t('Đã nhập {n} đợt', { n: res.count }))
  }

  // Skill theo bộ lọc, nhóm SBU → Level → Category (giữ thứ tự cây skill)
  const tree = []
  const child = (list, k, v, make) => list.find((x) => x[k] === v) || (list.push(make), make)
  filterBySearch(filterSkills(team.flat, f), q).forEach((s) => {
    const a = child(tree, 'sbu', s.sbu, { sbu: s.sbu, lvls: [] })
    const b = child(a.lvls, 'lvl', s.lvl, { lvl: s.lvl, cats: [] })
    child(b.cats, 'cat', s.cat, { cat: s.cat, items: [] }).items.push(s)
  })
  const allKeys = [...team.flat.map((s) => s.key), ...team.attItems.map((a) => 'attitude||' + a.id)]
  const doneOf = (m) => allKeys.filter((k) => scoreOf(d.values, m, k) != null).length

  return (
    <div className="space-y-3">
      {/* Chọn đợt */}
      <Card
        title={t('Đợt chấm')}
        icon={ClipboardCheck}
        actions={
          <>
            {canEdit && (
              <Button size="sm" variant="primary" icon={Plus} onClick={() => setShowNew(true)}>
                {t('Tạo đợt mới')}
              </Button>
            )}
            {isAdmin && <ExportButton team={team} sessions={data.sessions} actions={data.actions} />}
            {isAdmin && <ImportButton onSheets={onImportAll} />}
          </>
        }
      >
        {open.length ? (
          <div className="flex flex-wrap items-center gap-2">
            <Select
              className="w-auto max-w-full"
              value={cur ? cur.id : ''}
              onChange={(e) => pickSession(e.target.value)}
              options={[...open].reverse().map((s) => ({ value: s.id, label: `${s.date} · ${s.cycle ? `[${s.cycle}] ` : ''}${s.label || s.id}` }))}
            />
            {canEdit && (
              <Button size="sm" variant="danger" icon={Trash2} onClick={onDelete}>
                {t('Xóa đợt')}
              </Button>
            )}
            {lockedCount > 0 && (
              <span className="text-xs text-slate-400 inline-flex items-center gap-1">
                <Lock size={12} /> {t('{n} đợt đã khóa (xem ở Tổng quan / Tiến độ)', { n: lockedCount })}
              </span>
            )}
          </div>
        ) : (
          <Empty icon={ClipboardCheck}>
            {team.sessions.length ? t('Mọi đợt đều đã khóa. Tạo đợt mới để chấm tiếp.') : t('Chưa có đợt chấm điểm nào.')}
          </Empty>
        )}
        <FlashText msg={msg} />
      </Card>

      {cur && (
        <>
          {/* Chọn người: tự xuống dòng */}
          <ChipRow>
            {members.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMember(m)}
                className={cx(
                  'shrink-0 px-3 py-1.5 rounded-lg border text-sm font-medium inline-flex items-center gap-1.5',
                  m === mem ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-slate-700 border-slate-300 hover:border-brand-400',
                )}
              >
                {memLocked(cur, m) && <Lock size={12} />}
                {d.dirty[m] && <CircleDot size={12} className={m === mem ? 'text-amber-200' : 'text-amber-500'} />}
                {m}
                <span className={cx('text-[11px] tabular-nums', m === mem ? 'text-white/70' : 'text-slate-400')}>
                  {doneOf(m)}/{allKeys.length}
                </span>
              </button>
            ))}
          </ChipRow>

          <div className="flex flex-wrap items-center gap-2 justify-between">
            <TeamFilters team={team} value={f} onChange={setF} show={['sbu', 'lvl', 'cat', 'cat2']} />
            <div className="relative w-full sm:w-56">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input className="pl-8" value={q} placeholder={t('Tìm skill…')} onChange={(e) => setQ(e.target.value)} />
            </div>
            <Legend items={SCALE_LEGEND.map((s) => [s.range, s.label, s.v])} />
          </div>

          {readOnly && canEdit && (
            <div className="text-xs text-slate-500 inline-flex items-center gap-1">
              <Lock size={12} /> {t('{name} đã lưu & khóa trong đợt này — chỉ xem.', { name: mem })}
            </div>
          )}

          {/* Kỹ năng */}
          {tree.map((g) => (
            <section key={g.sbu} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <header
                className="px-4 py-2.5 font-semibold text-sm"
                style={{ color: sbuColor(g.sbu), background: sbuColor(g.sbu) + '15', borderLeft: '4px solid ' + sbuColor(g.sbu) }}
              >
                {g.sbu} · {mem}
              </header>
              {g.lvls.map((l) => (
                <div key={l.lvl}>
                  <div className="px-4 py-1.5 text-sm font-bold" style={{ background: LEVEL_BG[l.lvl] || '#f8fafc', color: sbuColor(g.sbu) }}>
                    {l.lvl} Level
                  </div>
                  {l.cats.map((c) => (
                    <div key={c.cat}>
                      <div className="px-4 py-1 bg-slate-50 text-xs font-semibold text-slate-500 border-y border-slate-100">{c.cat}</div>
                      {c.items.map((s) => (
                        <ScoreRow key={s.key} title={s.item} sub={s.cat2} old={oldOf(s.key)}>
                          <ScoreInput value={scoreOf(d.values, mem, s.key)} onChange={(v) => change(s.key, v)} readOnly={readOnly} />
                        </ScoreRow>
                      ))}
                    </div>
                  ))}
                </div>
              ))}
            </section>
          ))}
          {!tree.length && <Empty>{t('Không có kỹ năng nào khớp bộ lọc.')}</Empty>}

          {/* Thái độ: luôn hiện, không theo bộ lọc */}
          <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <header className="px-4 py-2.5 bg-emerald-50 space-y-1" style={{ borderLeft: '4px solid #10b981' }}>
              <div className="font-semibold text-sm text-emerald-700 flex items-center gap-2">
                <HeartHandshake size={15} /> {t('Thái độ — Chuyên môn · Giao tiếp · Kỷ luật')} · {mem}
              </div>
              <Legend items={ATT_LEGEND} />
            </header>
            {ATT_GROUPS.map((g) => (
              <div key={g.id}>
                <div className="px-4 py-1.5 text-xs font-bold uppercase tracking-wide" style={{ color: GROUP_STYLE[g.id][0], background: GROUP_STYLE[g.id][1] }}>
                  {t(g.label)}
                </div>
                {team.attItems
                  .filter((a) => a.group === g.id)
                  .map((a) => (
                    <ScoreRow key={a.id} title={a.label} sub={a.desc} old={oldOf('attitude||' + a.id)}>
                      <ScoreInput att value={scoreOf(d.values, mem, 'attitude||' + a.id)} onChange={(v) => change('attitude||' + a.id, v)} readOnly={readOnly} />
                    </ScoreRow>
                  ))}
                {/* Dòng tự tính từ điểm skill của đợt này — không chấm tay */}
                {AUTO_ATT.filter((a) => a.group === g.id).map((a) => (
                  <ScoreRow key={a.id} title={a.label} sub={t(a.desc)}>
                    <div className="h-9 rounded-lg border border-teal-200 bg-teal-50 px-3 flex items-center justify-between text-sm">
                      <span className="text-xs text-teal-700">{t('Tự tính')}</span>
                      <b className="tabular-nums" style={{ color: scoreColor(autoOf[a.id]) }}>
                        {fmt1(autoOf[a.id])}
                      </b>
                    </div>
                  </ScoreRow>
                ))}
              </div>
            ))}
          </section>

          {/* Thanh lưu dính đáy màn hình */}
          {canEdit && (
            <div className="sticky bottom-2 z-10 bg-white/95 backdrop-blur border border-slate-200 rounded-xl shadow-lg px-3 py-2 flex flex-wrap items-center gap-2">
              <span className={cx('text-xs mr-auto', dirtyCount ? 'text-amber-700 font-medium' : 'text-slate-400')}>
                {dirtyCount ? t('{n} người có điểm chưa lưu', { n: dirtyCount }) : t('Không có thay đổi chưa lưu')}
              </span>
              <Button variant="success" icon={Save} disabled={memLocked(cur, mem)} onClick={onSaveOne}>
                {t('Lưu & khóa {name}', { name: mem })}
              </Button>
              <Button variant="primary" icon={Lock} onClick={onSaveAll}>
                {t('Lưu & khóa cả đợt')}
              </Button>
            </div>
          )}
        </>
      )}

      {canEdit && <NewSessionModal open={showNew} onClose={() => setShowNew(false)} members={team.members} onCreate={onCreate} busy={busy} />}
    </div>
  )
}

/** Một dòng chấm: tên bên trái, ô điểm bên phải (trên điện thoại xếp dọc). old: điểm cũ khi ô đã đổi. */
function ScoreRow({ title, sub, old, children }) {
  const t = useT()
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4 px-4 py-2 border-b border-slate-50 hover:bg-slate-50">
      <div className="flex-1 min-w-0">
        <div className="text-sm text-slate-700">{title}</div>
        {sub && <div className="text-xs text-slate-400">{sub}</div>}
      </div>
      <div className="sm:w-56 shrink-0">
        {children}
        {old !== undefined && (
          <div className="text-[11px] font-medium text-amber-700 text-right mt-0.5">
            {t('cũ: {v}', { v: old == null ? '—' : old })}
          </div>
        )}
      </div>
    </div>
  )
}
