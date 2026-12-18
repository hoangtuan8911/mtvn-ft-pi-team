import { createInitialData } from './defaults'

const STORAGE_KEY = 'mtvn_local_v1'

export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const data = createInitialData()
      saveData(data)
      return data
    }
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') throw new Error('bad data')
    return parsed
  } catch {
    const data = createInitialData()
    saveData(data)
    return data
  }
}

export function saveData(data) {
  const next = { ...data, updatedAt: new Date().toISOString() }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  return next
}

export function exportJson(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `mtvn-local-backup_${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}

export async function importJsonFile(file) {
  const text = await file.text()
  const parsed = JSON.parse(text)
  if (!parsed || typeof parsed !== 'object') throw new Error('File không hợp lệ')
  if (!Array.isArray(parsed.members) || !parsed.scores) {
    throw new Error('Thiếu members/scores — không phải backup MTVN local')
  }
  return saveData({ ...createInitialData(), ...parsed, version: 1 })
}

export function resetData() {
  localStorage.removeItem(STORAGE_KEY)
  return loadData()
}
