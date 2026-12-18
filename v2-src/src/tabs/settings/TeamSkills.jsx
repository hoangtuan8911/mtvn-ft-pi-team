// Mục "Thành viên & kỹ năng" (chỉ admin, như bản cũ): danh sách thành viên, import cấu trúc skill từ Excel,
// và cây kỹ năng SBU → Level → Category → Skill (SkillTree.jsx). Xuất/nhập Excel ĐIỂM nằm ở tab Chấm điểm.
// Lưu: cfg (giữ nguyên attItems).
import { useState } from 'react'
import { Users, FileSpreadsheet, FolderTree, X, Plus } from 'lucide-react'
import { useData } from '../../data/DataContext.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { Card, Input, Button, useFlash, FlashText, confirmDo } from '../../ui/ui.jsx'
import { readWorkbook, sheetRows } from '../../lib/excel.js'
import { addMember, removeMember, importSkillStructure } from '../../lib/settings.js'
import SkillTree from './SkillTree.jsx'

// Nút chọn file (ẩn input)
export function FileButton({ icon, accept, onFile, children, variant = 'secondary' }) {
  return (
    <label className="relative">
      <Button variant={variant} icon={icon} className="pointer-events-none">
        {children}
      </Button>
      <input
        type="file"
        accept={accept}
        className="absolute inset-0 opacity-0 cursor-pointer"
        onChange={(e) => {
          const f = e.target.files && e.target.files[0]
          e.target.value = ''
          f && onFile(f)
        }}
      />
    </label>
  )
}

const readSheets = async (file) => {
  const wb = await readWorkbook(file)
  return wb.SheetNames.map((name) => ({ name, rows: sheetRows(wb.Sheets[name]) }))
}

export default function TeamSkills() {
  const t = useT()
  const { data, save, backupFirst } = useData()
  const { cfg } = data
  const [name, setName] = useState('')
  const [msg, flash] = useFlash(8000)

  const add = () => {
    const next = addMember(cfg.members, name)
    if (next !== cfg.members) save('cfg', { ...cfg, members: next })
    setName('')
  }
  const remove = (m) => confirmDo(t('Xóa {m} khỏi danh sách thành viên? Điểm cũ vẫn giữ.', { m })) && save('cfg', { ...cfg, members: removeMember(cfg.members, m) })

  const doStructure = async (file) => {
    try {
      const r = importSkillStructure(await readSheets(file))
      if (r.error) return flash(t(r.error))
      if (!confirmDo(t('Thay toàn bộ cây kỹ năng bằng cấu trúc trong file?') + '\n' + r.message)) return
      if (!(await backupFirst('skill-structure-import')).ok) return flash(t('Không sao lưu được lên cloud nên đã dừng để an toàn. Kiểm tra mạng rồi thử lại.'))
      await save('cfg', { ...cfg, skills: r.skills, skillCat2: r.skillCat2, members: r.members.length ? r.members : cfg.members })
      flash(r.message)
    } catch (e) {
      flash(t('Lỗi đọc file') + ': ' + (e.message || e))
    }
  }

  return (
    <>
      <Card title={t('Thành viên')} icon={Users}>
        <div className="flex flex-wrap gap-2 mb-3">
          {cfg.members.map((m) => (
            <span key={m} className="inline-flex items-center gap-1 bg-brand-50 border border-brand-100 text-brand-900 rounded-lg pl-3 pr-1 py-1 text-sm font-medium">
              {m}
              <button type="button" title={t('Xóa')} onClick={() => remove(m)} className="p-0.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50">
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2 max-w-md">
          <Input placeholder={t('Thêm thành viên…')} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
          <Button variant="primary" icon={Plus} onClick={add}>
            {t('Thêm')}
          </Button>
        </div>
      </Card>

      <Card title={t('Cấu trúc kỹ năng từ Excel')} icon={FileSpreadsheet}>
        <div className="flex flex-wrap gap-2">
          <FileButton icon={FolderTree} accept=".xlsx,.xls" onFile={doStructure}>
            {t('Nhập cấu trúc kỹ năng')}
          </FileButton>
        </div>
        <ul className="mt-3 text-xs text-slate-500 list-disc pl-5 space-y-0.5">
          <li>{t('Nhập cấu trúc: thay toàn bộ cây kỹ năng; nếu file có cột tên người thì thay cả danh sách thành viên.')}</li>
          <li>{t('Xuất / nhập Excel điểm: ở tab Chấm điểm.')}</li>
        </ul>
        <FlashText msg={msg} />
      </Card>

      <SkillTree />
    </>
  )
}
