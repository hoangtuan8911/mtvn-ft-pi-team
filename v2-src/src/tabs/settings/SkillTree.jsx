// Cây kỹ năng: SBU → Level (Basic/Advance/Expert) → Category → Skill. Bấm tên để đổi, X / thùng rác để xóa.
// Mỗi thay đổi lưu ngay vào cfg.skills (+ cfg.skillCat2 khi đổi tên / xóa).
import { useState } from 'react'
import { FolderTree, ChevronDown, ChevronRight, Trash2, X, Plus, Pencil } from 'lucide-react'
import { useData } from '../../data/DataContext.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { Card, Input, Button, IconButton, confirmDo } from '../../ui/ui.jsx'
import { LEVELS, sbuColor, skillKey } from '../../data/normalize.js'
import * as S from '../../lib/settings.js'

/** Chữ bấm vào để sửa tại chỗ (Enter / rời ô = lưu, Esc = hủy). */
function InlineEdit({ value, onSave, className }) {
  const t = useT()
  const [edit, setEdit] = useState(false)
  const [v, setV] = useState(value)
  if (edit)
    return (
      <Input
        autoFocus
        className="h-7 text-sm"
        value={v}
        onChange={(e) => setV(e.target.value)}
        onClick={(e) => e.stopPropagation()}
        onBlur={() => (v.trim() && v.trim() !== value && onSave(v.trim()), setEdit(false))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur() // lưu qua onBlur
          if (e.key === 'Escape') setV(value), setEdit(false)
        }}
      />
    )
  return (
    <span
      className={'group inline-flex items-center gap-1 cursor-pointer rounded px-1 hover:bg-amber-50 hover:text-amber-800 ' + (className || '')}
      onClick={(e) => (e.stopPropagation(), setV(value), setEdit(true))}
      title={t('Bấm để đổi tên')}
    >
      {value}
      <Pencil size={11} className="opacity-0 group-hover:opacity-60 shrink-0" />
    </span>
  )
}

/** Ô nhập + nút thêm */
function AddRow({ placeholder, label, onAdd, color }) {
  const [v, setV] = useState('')
  const go = () => (onAdd(v), setV(''))
  return (
    <div className="flex gap-2">
      <Input className="h-8 text-xs" placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} />
      <Button size="sm" icon={Plus} onClick={go} style={color ? { background: color, borderColor: color, color: '#fff' } : undefined}>
        {label}
      </Button>
    </div>
  )
}

export default function SkillTree() {
  const t = useT()
  const { data, save } = useData()
  const { cfg } = data
  const [closed, setClosed] = useState({}) // khóa nhóm đang thu gọn
  const toggle = (k) => setClosed((c) => ({ ...c, [k]: !c[k] }))
  // Gọi một hàm sửa cây trong lib/settings.js rồi lưu cfg
  const apply = (fn, ...args) => {
    const r = fn(cfg.skills, cfg.skillCat2, ...args)
    if (r.skills !== cfg.skills || r.skillCat2 !== cfg.skillCat2) save('cfg', { ...cfg, skills: r.skills, skillCat2: r.skillCat2 })
  }
  const Arrow = ({ k }) => (closed[k] ? <ChevronRight size={14} /> : <ChevronDown size={14} />)

  return (
    <Card title={t('Khung kỹ năng')} icon={FolderTree}>
      <p className="text-xs text-slate-500 mb-3">{t('Bấm vào tên để đổi · thùng rác / X để xóa · mọi thay đổi tự lưu.')}</p>
      <div className="space-y-3">
        {Object.entries(cfg.skills).map(([sbu, levels]) => {
          const color = sbuColor(sbu)
          return (
            <div key={sbu} className="rounded-xl border-2 overflow-hidden" style={{ borderColor: color + '55' }}>
              <div className="flex items-center gap-2 px-3 py-2.5 cursor-pointer select-none" style={{ background: color + '15' }} onClick={() => toggle(sbu)}>
                <span style={{ color }}>
                  <Arrow k={sbu} />
                </span>
                <b className="text-sm flex-1" style={{ color }}>
                  {sbu}
                </b>
                <span className="text-xs text-slate-500">
                  {S.countSkills(levels)} skill
                </span>
                <IconButton
                  icon={Trash2}
                  title={t('Xóa SBU')}
                  className="hover:!text-red-600"
                  onClick={(e) => (e.stopPropagation(), confirmDo(t('Xóa SBU {s} và toàn bộ skill bên trong?', { s: sbu })) && apply(S.deleteSbu, sbu))}
                />
              </div>
              {!closed[sbu] &&
                LEVELS.map((lvl) => {
                  const cats = levels[lvl] || {}
                  const lk = sbu + '__' + lvl
                  return (
                    <div key={lvl} className="border-t" style={{ borderColor: color + '22' }}>
                      <div className="flex items-center gap-2 px-4 py-1.5 cursor-pointer bg-slate-50" onClick={() => toggle(lk)}>
                        <Arrow k={lk} />
                        <span className="text-xs font-semibold" style={{ color }}>
                          {lvl}
                        </span>
                        <span className="text-xs text-slate-400">({S.countSkills(cats)} skill)</span>
                      </div>
                      {!closed[lk] && (
                        <div className="px-3 sm:px-4 py-2 space-y-2">
                          {Object.entries(cats).map(([cat, items]) => {
                            const ck = lk + '__' + cat
                            return (
                              <div key={cat} className="border border-slate-200 rounded-lg overflow-hidden">
                                <div className="flex items-center gap-2 px-2 py-1.5 bg-white cursor-pointer" onClick={() => toggle(ck)}>
                                  <span className="text-slate-400">
                                    <Arrow k={ck} />
                                  </span>
                                  <div className="flex-1 min-w-0">
                                    <InlineEdit value={cat} className="font-semibold text-sm text-slate-700" onSave={(n) => apply(S.renameCategory, sbu, lvl, cat, n)} />
                                  </div>
                                  <span className="text-xs text-slate-400">({items.length})</span>
                                  <IconButton
                                    icon={Trash2}
                                    title={t('Xóa category')}
                                    className="hover:!text-red-600"
                                    onClick={(e) => (e.stopPropagation(), confirmDo(t('Xóa category {c}?', { c: cat })) && apply(S.deleteCategory, sbu, lvl, cat))}
                                  />
                                </div>
                                {!closed[ck] && (
                                  <div className="px-2 pb-2 pt-1 border-t border-slate-100 space-y-0.5">
                                    {items.map((item) => {
                                      const c2 = cfg.skillCat2[skillKey(sbu, lvl, cat, item)]
                                      return (
                                        <div key={item} className="flex items-center gap-2 py-0.5 px-1 rounded hover:bg-slate-50">
                                          <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0" />
                                          <div className="flex-1 min-w-0">
                                            <InlineEdit value={item} className="text-sm text-slate-700" onSave={(n) => apply(S.renameSkill, sbu, lvl, cat, item, n)} />
                                            {c2 && <div className="text-[10px] text-teal-600 truncate px-1">{c2}</div>}
                                          </div>
                                          <IconButton icon={X} title={t('Xóa skill')} className="hover:!text-red-600" onClick={() => apply(S.deleteSkill, sbu, lvl, cat, item)} />
                                        </div>
                                      )
                                    })}
                                    <div className="pt-1.5 mt-1 border-t border-slate-100">
                                      <AddRow placeholder={t('Thêm skill…')} label="Skill" onAdd={(v) => apply(S.addSkill, sbu, lvl, cat, v)} />
                                    </div>
                                  </div>
                                )}
                              </div>
                            )
                          })}
                          <AddRow
                            placeholder={t('Thêm category vào {l}…', { l: lvl })}
                            label="Category"
                            color={color}
                            onAdd={(v) => apply(S.addCategory, sbu, lvl, v)}
                          />
                        </div>
                      )}
                    </div>
                  )
                })}
            </div>
          )
        })}
      </div>
      <div className="mt-3 max-w-xl">
        <AddRow placeholder={t('Thêm SBU mới (vd: Vision System)…')} label="SBU" onAdd={(v) => apply(S.addSbu, v)} />
      </div>
    </Card>
  )
}
