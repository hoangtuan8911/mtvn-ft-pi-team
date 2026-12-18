// Sao lưu lên cloud: trước thao tác lớn (nhập Excel, xóa toàn bộ, khôi phục…), giống bkRequireCloud của bản cũ,
// và tự động mỗi ngày 1 bản (dailyBackup, gọi khi mở app). Lịch sử backups/hist chỉ giữ HIST_KEEP bản mới nhất.
// Ghi vào backups/latest, backups/prev (bản latest trước đó), backups/meta, backups/hist/<thời điểm>
// đúng định dạng bản cũ, nên nút "Restore Cloud" của bản cũ vẫn đọc được.
import { readOnce, write, listKeys, removeChildren } from './firebase.js'
import { histToDelete } from '../lib/rawJson.js'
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
  await pruneHist(AUTO_PRUNE_MAX)
  return { ok: true }
}

export const HIST_KEEP = 10 // anh Nick: giữ 10 bản gần nhất (18/12/2026)
const AUTO_PRUNE_MAX = 20 // tự dọn tối đa ngần này bản; nhiều hơn thì để nút "Dọn lịch sử sao lưu" làm

/** Xóa các bản backups/hist cũ, chỉ giữ HIST_KEEP bản mới nhất. Quá `max` bản cần xóa thì không làm gì. Lỗi thì bỏ qua. */
export async function pruneHist(max = Infinity) {
  try {
    const del = histToDelete(await listKeys('backups/hist'), HIST_KEEP)
    if (del.length && del.length <= max) await removeChildren('backups/hist', del)
  } catch (err) {
    console.warn('pruneHist', err)
  }
}

const localDay = (iso) => (iso ? new Date(iso).toLocaleDateString('en-CA') : '')

/** Tự sao lưu mỗi ngày 1 bản: hôm nay (theo giờ máy) chưa có bản nào thì sao lưu. */
export async function dailyBackup(p) {
  let meta
  try {
    meta = await readOnce('backups/meta')
  } catch {
    return { ok: false }
  }
  if (meta && localDay(meta.at) === localDay(p.at)) return { ok: true, skipped: true }
  return pushCloudBackup(p)
}
