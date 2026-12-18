// Kết nối Firebase Realtime Database — cùng database với bản cũ.
// v2 đang ở CHẾ ĐỘ CHỈ ĐỌC: mọi lệnh ghi bị chặn ở đây, nên không thể làm hỏng dữ liệu thật.
import { initializeApp } from 'firebase/app'
import { getDatabase, ref, onValue, get, set } from 'firebase/database'
import { toFb, fromFb } from './codec.js'

// Đổi thành true khi anh duyệt cho v2 ghi lên cloud.
export const WRITE_ENABLED = false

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

/** Đọc toàn bộ database ở dạng gốc (mỗi mục còn {_json}) — dùng cho nút "Tải toàn bộ dữ liệu cloud". */
export async function readRoot() {
  const snap = await get(ref(database()))
  return snap.exists() ? snap.val() : null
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
