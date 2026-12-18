// Pop-up "Bản cập nhật mới": hiện một lần trên mỗi máy / trình duyệt cho mỗi bản cập nhật (xem src/changelog.js).
import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { CHANGELOG } from '../changelog.js'
import { unseenUpdates } from '../lib/updateNotice.js'
import { Modal, Button } from '../ui/ui.jsx'

const KEY = 'v2_seen_update'
const readSeen = () => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export default function UpdateNotice() {
  const [list, setList] = useState(() => unseenUpdates(CHANGELOG, readSeen()))
  if (!list.length || typeof document === 'undefined') return null // không có trang (thử hiển thị trên máy chủ)
  const close = () => {
    try {
      localStorage.setItem(KEY, CHANGELOG[0].id)
    } catch {
      /* trình duyệt chặn lưu: lần sau hiện lại, không sao */
    }
    setList([])
  }
  return (
    <Modal
      open
      onClose={close}
      title={
        <span className="flex items-center gap-2">
          <Sparkles size={18} className="text-brand-600" /> Bản cập nhật mới
        </span>
      }
      footer={
        <Button variant="primary" onClick={close}>
          Đã hiểu
        </Button>
      }
    >
      <p className="text-xs text-slate-500 mb-3">Cập nhật lúc: {__BUILD_TIME__}</p>
      {list.map((e) => (
        <div key={e.id} className="mb-3 last:mb-0">
          {list.length > 1 && <div className="text-xs font-semibold text-slate-500 mb-1">{e.date}</div>}
          <ul className="space-y-1.5">
            {e.items.map((x, i) => (
              <li key={i} className="flex gap-2 text-sm text-slate-700">
                <span className="text-brand-600 mt-0.5">•</span>
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Modal>
  )
}
