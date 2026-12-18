// Kết nối Firebase Realtime Database — cùng database với bản cũ.
// Ghi cloud đang BẬT (anh Nick duyệt 18/12/2026). Đổi WRITE_ENABLED = false để quay về chỉ đọc.
import { initializeApp } from 'firebase/app'
import { getDatabase, ref, onValue, get, set, update } from 'firebase/database'
import { toFb, fromFb } from './codec.js'

export const WRITE_ENABLED = true

const FB_CONFIG = {
  apiKey: 'AIzaSyC51IJLmqkG2k4kDeVEWsv8KkebrZ9Xe_M',
  authDomain: 'teamperformance-a5879.firebaseapp.com',
  databaseURL: 'https://teamperformance-a5879-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'teamperformance-a5879',
  storageBucket: 'teamperformance-a5879.firebasestorage.app',
  messagingSenderId: '376419768304',
  appId: '1:376419768304:web:01255a76addacc6ba6af35',
}

let db = null
function database() {
  if (!db) db = getDatabase(initializeApp(FB_CONFIG, 'mtvn-v2'))
  return db
}

/** Theo dõi một mục; cb nhận giá trị đã giải mã (hoặc null). Trả về hàm hủy. */
export function listen(path, cb, onError) {
  return onValue(
    ref(database(), path),
    (snap) => cb(snap.exists() ? fromFb(snap.val()) : null),
    (err) => onError && onError(err),
  )
}

/** Đọc một lần (dùng cho đăng nhập: lấy danh sách user mới nhất). */
export async function readOnce(path) {
  const snap = await get(ref(database(), path))
  return snap.exists() ? fromFb(snap.val()) : null
}

// ---- Tải toàn bộ database ở dạng gốc (nút "Tải bản gốc") ----
// Không đọc cả gốc một lần: bản cũ tự sao lưu đầy đủ vào backups/hist/<thời điểm> (mỗi 15 phút, sau mỗi lần lưu,
// mỗi lần mở app — mỗi bản vài MB, không bao giờ xóa) nên database rất lớn. Ở đây đọc qua REST từng nhánh,
// liệt kê khóa bằng ?shallow=true, và KHÔNG tải backups/hist (chỉ đếm số bản).
const SPLIT = ['backups'] // nhánh được tách để đọc từng bản con
const SKIP = 'backups/hist' // chỉ liệt kê khóa, không tải
const urlOf = (path, q = '') =>
  FB_CONFIG.databaseURL + '/' + path.split('/').filter(Boolean).map(encodeURIComponent).join('/') + '.json' + q

async function restText(path, q) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 90000)
  try {
    const res = await fetch(urlOf(path, q), { signal: ctl.signal, cache: 'no-store' })
    if (!res.ok) throw new Error(`${path || '/'}: HTTP ${res.status}`)
    return await res.text()
  } catch (e) {
    throw ctl.signal.aborted ? new Error(`${path || '/'}: quá 90 giây`) : e
  } finally {
    clearTimeout(timer)
  }
}

/** Đọc toàn bộ database theo từng nhánh, trừ backups/hist.
 *  onProgress({ done, total, bytes }). Trả về { leaves: [[path, text]], histKeys: [khóa của backups/hist] }. */
export async function readRootParts(onProgress = () => {}) {
  const paths = []
  let histKeys = []
  const shallow = async (path) => JSON.parse(await restText(path, '?shallow=true'))
  const collect = async (path) => {
    const v = await shallow(path)
    if (!v || typeof v !== 'object') return path && paths.push(path) // giá trị đơn giản: đọc nguyên
    for (const k of Object.keys(v)) {
      const p = path ? path + '/' + k : k
      if (p === SKIP) histKeys = Object.keys((await shallow(p)) || {})
      else if (SPLIT.includes(p)) await collect(p)
      else paths.push(p)
    }
  }
  await collect('')
  const leaves = []
  let bytes = 0
  onProgress({ done: 0, total: paths.length, bytes })
  for (const p of paths) {
    const text = await restText(p)
    bytes += text.length
    leaves.push([p, text])
    onProgress({ done: leaves.length, total: paths.length, bytes })
  }
  return { leaves, histKeys }
}

/** Danh sách khóa con của một nhánh (REST ?shallow=true, không tải nội dung). */
export async function listKeys(path) {
  return Object.keys(JSON.parse(await restText(path, '?shallow=true')) || {})
}

/** Xóa các mục con `keys` của nhánh `path` (chỉ trong nhánh đó), mỗi lần 500 khóa. onProgress(đã xóa). */
export async function removeChildren(path, keys, onProgress = () => {}) {
  if (!WRITE_ENABLED) throw new Error('Ghi cloud đang tắt')
  const bad = keys.find((k) => !k || /[/.#$[\]]/.test(k))
  if (bad !== undefined) throw new Error('Khóa không hợp lệ: ' + bad)
  for (let i = 0; i < keys.length; i += 500) {
    const chunk = keys.slice(i, i + 500)
    await update(ref(database(), path), Object.fromEntries(chunk.map((k) => [k, null])))
    onProgress(Math.min(i + 500, keys.length))
  }
}

/** Ghi một mục theo đúng định dạng cũ {_json}. Bị chặn khi WRITE_ENABLED = false. */
export async function write(path, value) {
  if (!WRITE_ENABLED) return { ok: false, blocked: true }
  try {
    await set(ref(database(), path), toFb(value))
    return { ok: true }
  } catch (err) {
    console.error('Firebase write', path, err)
    return { ok: false, error: err }
  }
}
