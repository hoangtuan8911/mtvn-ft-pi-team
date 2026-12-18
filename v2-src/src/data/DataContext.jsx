// Kho dữ liệu chung của app. Đọc trực tiếp từ Firebase (hoặc file backup / dữ liệu mẫu).
// Khi WRITE_ENABLED = false, hoặc đang xem file / dữ liệu mẫu: mọi thay đổi chỉ nằm trong bộ nhớ trang, tải lại trang là mất.
import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import { listen, write, WRITE_ENABLED } from './firebase.js'
import { COLLECTIONS, emptyData, dataFromBackup, backupFromData } from './collections.js'
import { pushCloudBackup, dailyBackup } from './cloudBackup.js'

const DataCtx = createContext(null)

export function DataProvider({ children, demo }) {
  const [data, setData] = useState(() => (demo ? dataFromBackup(demo) : emptyData()))
  // source: cloud | file | demo ; status: connecting | connected | offline
  const [source, setSource] = useState(demo ? 'demo' : 'cloud')
  const [status, setStatus] = useState(demo ? 'connected' : 'connecting')
  const [loaded, setLoaded] = useState(() => (demo ? Object.keys(COLLECTIONS) : []))
  const [localEdits, setLocalEdits] = useState({}) // path → số lần sửa chưa lưu cloud
  const editedRef = useRef({})
  const dataRef = useRef(data) // bản mới nhất, để save(path, fn) gọi liên tiếp không đè nhau
  const sourceRef = useRef(source)
  sourceRef.current = source
  const loadedRef = useRef(loaded)
  loadedRef.current = loaded
  const setPath = useCallback((path, value) => {
    dataRef.current = { ...dataRef.current, [path]: value }
    setData((d) => ({ ...d, [path]: value }))
  }, [])

  useEffect(() => {
    if (source !== 'cloud') return
    let gotAny = false
    const timer = setTimeout(() => !gotAny && setStatus('offline'), 12000)
    const unsubs = Object.keys(COLLECTIONS).map((path) =>
      listen(
        path,
        (raw) => {
          gotAny = true
          setStatus('connected')
          setLoaded((l) => (l.includes(path) ? l : [...l, path]))
          if (editedRef.current[path]) return // đang có thay đổi tại máy → không đè
          setPath(path, COLLECTIONS[path].norm(raw))
        },
        (err) => {
          console.warn('listen', path, err)
          setStatus('offline')
        },
      ),
    )
    return () => {
      clearTimeout(timer)
      unsubs.forEach((u) => u && u())
    }
  }, [source, setPath])

  /** Lưu một mục. value có thể là hàm (giá trị cũ → giá trị mới). Cập nhật giao diện ngay; lên cloud chỉ khi được bật ghi.
   *  An toàn: chỉ ghi khi đang dùng dữ liệu cloud (không phải file / mẫu) và mục đó đã tải xong từ cloud,
   *  để không bao giờ đè dữ liệu thật bằng dữ liệu rỗng hoặc dữ liệu mẫu. */
  const save = useCallback(async (path, valueOrFn) => {
    const value = typeof valueOrFn === 'function' ? valueOrFn(dataRef.current[path]) : valueOrFn
    setPath(path, value)
    const canWrite = sourceRef.current === 'cloud' && loadedRef.current.includes(path)
    const res = canWrite ? await write(path, value) : { ok: false, blocked: true }
    if (!res.ok) {
      editedRef.current[path] = true
      setLocalEdits((e) => ({ ...e, [path]: (e[path] || 0) + 1 }))
    }
    return res
  }, [setPath])

  // Tự sao lưu mỗi ngày 1 bản, sau khi đã tải đủ mọi mục từ cloud (không bao giờ sao lưu dữ liệu thiếu).
  const allLoaded = loaded.length === Object.keys(COLLECTIONS).length
  const dailyDone = useRef(false)
  useEffect(() => {
    if (!WRITE_ENABLED || source !== 'cloud' || !allLoaded || dailyDone.current) return
    const timer = setTimeout(() => {
      dailyDone.current = true
      dailyBackup(backupFromData(dataRef.current, 'daily'))
    }, 5000)
    return () => clearTimeout(timer)
  }, [source, allLoaded])

  /** Gọi trước thao tác lớn. Ghi cloud đang bật → sao lưu lên backups/* trước; lỗi thì trả ok:false để dừng thao tác. */
  const backupFirst = useCallback(async (reason) => {
    if (!WRITE_ENABLED || sourceRef.current !== 'cloud') return { ok: true, skipped: true }
    return pushCloudBackup(backupFromData(dataRef.current, reason))
  }, [])

  const loadBackup = useCallback((payload) => {
    const d = dataFromBackup(payload)
    editedRef.current = {}
    setLocalEdits({})
    setSource('file')
    setStatus('connected')
    setLoaded(Object.keys(COLLECTIONS))
    dataRef.current = d
    setData(d)
  }, [])

  const value = {
    data,
    save,
    source,
    status,
    loaded,
    localEdits,
    editCount: Object.values(localEdits).reduce((s, n) => s + n, 0),
    writeEnabled: WRITE_ENABLED,
    loadBackup,
    backupFirst,
  }
  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>
}

export const useData = () => useContext(DataCtx)
