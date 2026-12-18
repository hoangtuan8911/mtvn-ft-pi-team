import { useEffect, useState } from 'react'
import { useData } from '../state/DataContext'
import LoginModal from './LoginModal'

export default function Header() {
  const { sess, logout, data, doExport, doImport, doReset, isAdmin } = useData()
  const [openLogin, setOpenLogin] = useState(false)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const stamp = now.toLocaleString('vi-VN', { timeZone: 'Asia/Saigon', hour12: false })

  return (
    <header className="app-header">
      <div className="brand">
        <img src="/takkebong-logo.png" alt="TaKebong" width={40} height={40} />
        <div>
          <h1>Field Tech PI — Local</h1>
          <p>MVP test trên Mac · data local · chưa gắn Firebase</p>
        </div>
      </div>
      <div className="header-meta">
        <div className="chip">{stamp} (UTC+7)</div>
        <div className="chip ok">💾 Local · cập nhật {data.updatedAt?.slice(0, 19)?.replace('T', ' ') || '—'}</div>
        {sess ? (
          <>
            <span className="chip user">{sess.name || sess.login}{sess.role === 'admin' ? ' · admin' : ''}</span>
            <button type="button" className="btn ghost" onClick={logout}>
              Đăng xuất
            </button>
          </>
        ) : (
          <button type="button" className="btn dark" onClick={() => setOpenLogin(true)}>
            Đăng nhập
          </button>
        )}
      </div>
      <div className="header-actions">
        <button type="button" className="btn" onClick={doExport}>
          Backup JSON
        </button>
        <label className="btn file">
          Restore file
          <input
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              try {
                await doImport(f)
                alert('Đã nhập backup local')
              } catch (err) {
                alert(err.message || String(err))
              }
            }}
          />
        </label>
        {isAdmin ? (
          <button type="button" className="btn danger" onClick={doReset}>
            Reset demo
          </button>
        ) : null}
      </div>
      <LoginModal open={openLogin} onClose={() => setOpenLogin(false)} />
    </header>
  )
}
