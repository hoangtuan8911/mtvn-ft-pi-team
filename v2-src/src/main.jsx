import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// ?demo=1 → chạy bằng dữ liệu mẫu (không cần cloud), dùng để thử giao diện.
async function start() {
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
