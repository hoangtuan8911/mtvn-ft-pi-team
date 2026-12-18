import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useData } from '../state/DataContext'

export default function LoginModal({ open, onClose }) {
  const { login } = useData()
  const [user, setUser] = useState('')
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  if (!open) return null

  function submit(e) {
    e?.preventDefault()
    setBusy(true)
    setMsg('')
    const r = login(user, pw)
    setBusy(false)
    if (!r.ok) {
      setMsg(r.error)
      return
    }
    onClose()
  }

  return createPortal(
    <div
      className="modal-overlay"
      onMouseDown={(ev) => {
        if (ev.target === ev.currentTarget) onClose()
      }}
    >
      <form className="modal-card" onSubmit={submit} onMouseDown={(e) => e.stopPropagation()}>
        <h2>Đăng nhập (local)</h2>
        <p className="muted">Demo: <code>nicklai</code> / <code>admin123</code> hoặc <code>ace</code> / <code>ft123</code></p>
        <label>
          Tên đăng nhập
          <input autoFocus value={user} onChange={(e) => setUser(e.target.value)} placeholder="vd: nicklai" />
        </label>
        <label>
          Mật khẩu
          <input
            type="password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            placeholder="Mật khẩu"
          />
        </label>
        {msg ? <div className="err">{msg}</div> : null}
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
        <div className="row end">
          <button type="button" className="btn ghost" onClick={onClose}>
            Hủy
          </button>
        </div>
      </form>
    </div>,
    document.body,
  )
}
