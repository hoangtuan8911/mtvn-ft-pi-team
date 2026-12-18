// Đọc / ghi Excel bằng thư viện xlsx (cùng phiên bản bản cũ dùng).
import * as XLSX from 'xlsx'
export { XLSX }

/** Đọc file người dùng chọn → workbook */
export async function readWorkbook(file) {
  const buf = await file.arrayBuffer()
  return XLSX.read(buf, { type: 'array', cellDates: false })
}

/** Sheet → mảng các dòng (mỗi dòng là mảng ô), giữ ô trống là '' */
export const sheetRows = (ws) => XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false })

/** Sheet → mảng object theo dòng tiêu đề */
export const sheetObjects = (ws) => XLSX.utils.sheet_to_json(ws, { defval: '', raw: false })

/** Tải xuống file Excel. sheets: [{ name, rows: mảng mảng hoặc mảng object }] */
export function downloadWorkbook(filename, sheets) {
  const wb = XLSX.utils.book_new()
  sheets.forEach(({ name, rows }) => {
    const ws = rows.length && !Array.isArray(rows[0]) ? XLSX.utils.json_to_sheet(rows) : XLSX.utils.aoa_to_sheet(rows)
    XLSX.utils.book_append_sheet(wb, ws, String(name).slice(0, 31))
  })
  XLSX.writeFile(wb, filename)
}

/** Tải xuống một file văn bản / JSON */
// text: một chuỗi, hoặc mảng các mảnh chuỗi (file lớn, tránh nối thành một chuỗi khổng lồ).
export function downloadText(filename, text, type = 'application/json') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(Array.isArray(text) ? text : [text], { type }))
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
