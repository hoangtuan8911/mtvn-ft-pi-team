import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { loadData, saveData, exportJson, importJsonFile, resetData } from '../data/store'
import { attitudeKey } from '../lib/skills'

const DataCtx = createContext(null)

export function DataProvider({ children }) {
  const [data, setData] = useState(() => loadData())
  const [sess, setSess] = useState(null)

  const persist = useCallback((next) => {
    const saved = saveData(next)
    setData(saved)
    return saved
  }, [])

  const login = useCallback(
    (loginName, password) => {
      const user = (data.users || []).find(
        (u) => String(u.login).toLowerCase() === String(loginName).trim().toLowerCase(),
      )
      if (!user || String(user.password) !== String(password)) {
        return { ok: false, error: 'Sai tên đăng nhập hoặc mật khẩu' }
      }
      setSess({ login: user.login, name: user.name, role: user.role })
      return { ok: true }
    },
    [data.users],
  )

  const logout = useCallback(() => setSess(null), [])

  const canEdit = !!(sess && (sess.role === 'admin' || sess.role === 'user'))

  const activeSessionId = data.sessions?.[0]?.id

  const setScore = useCallback(
    (sessionId, member, key, value) => {
      if (!canEdit) return
      const scores = structuredClone(data.scores || {})
      if (!scores[sessionId]) scores[sessionId] = {}
      if (!scores[sessionId][member]) scores[sessionId][member] = {}
      if (value == null || value === '') delete scores[sessionId][member][key]
      else scores[sessionId][member][key] = Number(value)
      persist({ ...data, scores })
    },
    [canEdit, data, persist],
  )

  const setAttitude = useCallback(
    (sessionId, member, attId, value) => {
      setScore(sessionId, member, attitudeKey(attId), value)
    },
    [setScore],
  )

  const doExport = useCallback(() => exportJson(data), [data])

  const doImport = useCallback(async (file) => {
    const next = await importJsonFile(file)
    setData(next)
    return next
  }, [])

  const doReset = useCallback(() => {
    if (!confirm('Xóa data local và tạo lại bản demo?')) return
    setData(resetData())
    setSess(null)
  }, [])

  const value = useMemo(
    () => ({
      data,
      sess,
      canEdit,
      isAdmin: sess?.role === 'admin',
      activeSessionId,
      login,
      logout,
      setScore,
      setAttitude,
      doExport,
      doImport,
      doReset,
      persist,
    }),
    [
      data,
      sess,
      canEdit,
      activeSessionId,
      login,
      logout,
      setScore,
      setAttitude,
      doExport,
      doImport,
      doReset,
      persist,
    ],
  )

  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>
}

export function useData() {
  const ctx = useContext(DataCtx)
  if (!ctx) throw new Error('useData outside provider')
  return ctx
}
