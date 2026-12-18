// Xuất / nhập Excel toàn bộ điểm (bản cũ đặt ở Cài đặt, chỉ admin). Định dạng file giống bản cũ:
// mỗi đợt một sheet (SBU, Level, Category, [2nd Category], Skill, tên người...), thêm sheet "Action Items" và "Sessions".
import { useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { Modal, Button, Field, Select } from '../../ui/ui.jsx'
import { XLSX, readWorkbook, sheetRows } from '../../lib/excel.js'
import { buildExport, pickExportSessions } from '../../lib/assess.js'
import { useT } from '../../i18n/i18n.jsx'

/** sessions: thứ tự gốc của dữ liệu ('latest' = đợt cuối danh sách, như bản cũ). */
export function ExportButton({ team, sessions, actions }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [choice, setChoice] = useState('latest')

  const run = () => {
    const sheets = buildExport({
      members: team.members,
      flat: team.flat,
      attItems: team.attItems,
      sessions: pickExportSessions(sessions, choice),
      scores: team.scores,
      actions,
    })
    const wb = XLSX.utils.book_new()
    sheets.forEach(({ name, rows, cols }) => {
      const ws = XLSX.utils.aoa_to_sheet(rows)
      ws['!cols'] = cols.map((wch) => ({ wch }))
      XLSX.utils.book_append_sheet(wb, ws, name)
    })
    XLSX.writeFile(wb, `MT_Skills_Assessment_${new Date().toISOString().slice(0, 10)}.xlsx`)
    setOpen(false)
  }

  return (
    <>
      <Button size="sm" icon={Download} disabled={!sessions.length} onClick={() => setOpen(true)}>
        {t('Xuất Excel')}
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('Xuất Excel điểm')}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>{t('Hủy')}</Button>
            <Button variant="primary" icon={Download} onClick={run}>
              {t('Tải file')}
            </Button>
          </>
        }
      >
        <Field label={t('Đợt cần xuất')}>
          <Select
            value={choice}
            onChange={(e) => setChoice(e.target.value)}
            options={[
              { value: 'latest', label: t('Đợt mới nhất') },
              { value: 'all', label: t('Tất cả các đợt') },
              ...sessions.map((s) => ({ value: s.id, label: `${s.date} · [${s.cycle}] ${s.label || s.id}` })),
            ]}
          />
        </Field>
      </Modal>
    </>
  )
}

/** Nút chọn file; onSheets nhận [{ name, rows }] của mọi sheet. */
export function ImportButton({ label, onSheets }) {
  const t = useT()
  return (
    <label className="inline-flex items-center justify-center h-7 px-2 gap-1 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap">
      <Upload size={13} />
      {label || t('Nhập Excel')}
      <input
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files[0]
          e.target.value = ''
          if (!f) return
          let sheets
          try {
            sheets = await readSheets(f)
          } catch {
            return alert(t('Không đọc được file Excel.'))
          }
          onSheets(sheets)
        }}
      />
    </label>
  )
}

export async function readSheets(file) {
  const wb = await readWorkbook(file)
  return wb.SheetNames.map((name) => ({ name, rows: sheetRows(wb.Sheets[name]) }))
}
