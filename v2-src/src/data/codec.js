// Bản cũ lưu mỗi mục dưới dạng {_json: "<chuỗi JSON>"}; v2 giữ đúng định dạng này.
export function toFb(value) {
  try {
    return { _json: JSON.stringify(value ?? null) }
  } catch {
    return { _json: 'null' }
  }
}

export function fromFb(raw) {
  if (raw && typeof raw._json === 'string') {
    try {
      return JSON.parse(raw._json)
    } catch {
      return null
    }
  }
  return raw
}

export function isEmpty(v) {
  return v == null || (Array.isArray(v) ? !v.length : typeof v === 'object' && !Object.keys(v).length)
}
