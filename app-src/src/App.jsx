import { useState } from 'react'
import Header from './components/Header'
import Dashboard from './pages/Dashboard'
import Assess from './pages/Assess'
import { DataProvider } from './state/DataContext'
import './index.css'

const TABS = [
  { id: 'dashboard', label: '📊 Tổng quan' },
  { id: 'assess', label: '✏️ Assess' },
]

export default function App() {
  const [tab, setTab] = useState('dashboard')

  return (
    <DataProvider>
      <div className="app-shell">
        <Header />
        <nav className="tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={tab === t.id ? 'on' : ''}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <main className="main">{tab === 'dashboard' ? <Dashboard /> : <Assess />}</main>
        <footer className="footer">
          MTVN Local MVP · code đọc được trong <code>app-src/</code> · Firebase gắn sau
        </footer>
      </div>
    </DataProvider>
  )
}
