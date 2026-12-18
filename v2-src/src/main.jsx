import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// ?demo=1 → chạy bằng dữ liệu mẫu (không cần cloud), dùng để thử giao diện.
async function start() {
  // Nút "Tải lại trang" thêm ?v=... để lấy bản mới; xóa đi cho địa chỉ gọn.
  const u = new URL(window.location.href)
  if (u.searchParams.has('v')) {
    u.searchParams.delete('v')
    window.history.replaceState(null, '', u.toString())
  }
  let demo = null
  if (new URLSearchParams(window.location.search).has('demo')) {
    demo = (await import('./data/demo.js')).makeDemo()
  }
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App demo={demo} />
    </StrictMode>,
  )
}
start()
