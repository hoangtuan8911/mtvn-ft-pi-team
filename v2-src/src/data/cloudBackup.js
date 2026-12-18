// Sao lưu lên cloud trước thao tác lớn (nhập Excel, xóa toàn bộ, khôi phục…), giống bkRequireCloud của bản cũ.
// Ghi vào backups/latest, backups/prev (bản latest trước đó), backups/meta, backups/hist/<thời điểm>
// đúng định dạng bản cũ, nên nút "Restore Cloud" của bản cũ vẫn đọc được.
import { readOnce, write } from './firebase.js'
import { backupWorth, backupSummary } from '../lib/settings.js'

export async function pushCloudBackup(p) {
  if (!backupWorth(p)) return { ok: true, empty: true } // không có gì đáng sao lưu
  let prev = null
  try {
    prev = await readOnce('backups/latest')
  } catch {
    /* không đọc được bản trước thì chỉ ghi bản mới */
  }
  const { v, quan_sat, ...hist } = p // bản cũ không lưu v / quan_sat trong hist
  const steps = []
  if (prev && prev.at && prev.at !== p.at) steps.push(['backups/prev', prev])
  steps.push(['backups/latest', p])
  steps.push(['backups/meta', { at: p.at, reason: p.reason, scoreCount: backupSummary(p).scores, sessions: (p.sessions || []).length }])
  steps.push(['backups/hist/' + String(p.at).replace(/[.#$[\]]/g, '_'), { ...hist, scoreCount: backupSummary(p).scores }])
  for (const [path, value] of steps) {
    const res = await write(path, value)
    if (!res.ok) return { ok: false }
  }
  return { ok: true }
}
