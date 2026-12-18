import { lazy, Suspense, useEffect, useState } from 'react'
import { LangProvider } from './i18n/i18n.jsx'
import { DataProvider, useData } from './data/DataContext.jsx'
import { AuthProvider, useAuth } from './lib/AuthContext.jsx'
import { NavCtx } from './lib/NavContext.jsx'
import { GROUPS } from './tabs/registry.js'
import Header from './layout/Header.jsx'
import Nav from './layout/Nav.jsx'
import ReadOnlyBanner from './layout/ReadOnlyBanner.jsx'
import HelpModal from './layout/HelpModal.jsx'
import UpdateNotice from './layout/UpdateNotice.jsx'
import ErrorBoundary from './ui/ErrorBoundary.jsx'

// Mỗi tab một file trong src/tabs/, chỉ tải khi mở.
const PANELS = {
  dashboard: lazy(() => import('./tabs/Dashboard.jsx')),
  assess: lazy(() => import('./tabs/Assess.jsx')),
  suggest: lazy(() => import('./tabs/Suggest.jsx')),
  heatmap: lazy(() => import('./tabs/Heatmap.jsx')),
  progress: lazy(() => import('./tabs/Progress.jsx')),
  actions: lazy(() => import('./tabs/Pdca.jsx')),
  kpi: lazy(() => import('./tabs/Kpi.jsx')),
  jobnote: lazy(() => import('./tabs/JobNote.jsx')),
  issues: lazy(() => import('./tabs/Issues.jsx')),
  pendingjobs: lazy(() => import('./tabs/PendingJobs.jsx')),
  sharepoint: lazy(() => import('./tabs/Sharepoint.jsx')),
  conversation: lazy(() => import('./tabs/Conversation.jsx')),
  settings: lazy(() => import('./tabs/Settings.jsx')),
}
const ALL_TABS = GROUPS.flatMap((g) => g.tabs)

function readHash() {
  const h = window.location.hash.replace('#', '')
  return PANELS[h] ? h : 'dashboard'
}

function Shell() {
  const { canSee, sess } = useAuth()
  const { loaded, source } = useData()
  const [tab, setTab] = useState(readHash)
  const [focus, setFocus] = useState(null)
  const [help, setHelp] = useState(false)

  const go = (id, f = null) => {
    setTab(id)
    setFocus(f ? { ...f, token: Date.now() } : null)
    if (window.location.hash !== '#' + id) window.history.replaceState(null, '', '#' + id)
    window.scrollTo(0, 0)
  }
  // Không có quyền xem tab hiện tại → chuyển sang tab đầu tiên xem được
  useEffect(() => {
    if (!canSee(tab)) {
      const hit = ALL_TABS.find(canSee)
      if (hit) go(hit)
    }
  })

  const Panel = PANELS[tab]
  const waiting = source === 'cloud' && loaded.length < 3
  return (
    <NavCtx.Provider value={{ tab, go, focus }}>
      <div className="min-h-full flex flex-col">
        <Header onHelp={() => setHelp(true)} />
        <ReadOnlyBanner />
        <Nav tab={tab} go={go} />
        <main className="flex-1 w-full max-w-[1600px] mx-auto px-2 sm:px-4 py-3">
          {waiting ? (
            <div className="text-center text-slate-400 py-20 text-sm">Đang tải dữ liệu…</div>
          ) : (
            <Suspense fallback={<div className="text-center text-slate-400 py-20 text-sm">…</div>}>
              <ErrorBoundary key={tab}>
                <Panel />
              </ErrorBoundary>
            </Suspense>
          )}
        </main>
        <footer className="text-center text-[11px] text-slate-400 py-3">Copyright by Nick Lai (Lại Hoàng Tuấn) · Last update: {__BUILD_TIME__}</footer>
      </div>
      <HelpModal open={help} onClose={() => setHelp(false)} tab={tab} />
      {sess && <UpdateNotice />}
    </NavCtx.Provider>
  )
}

export default function App({ demo }) {
  return (
    <LangProvider>
      <DataProvider demo={demo}>
        <AuthProvider>
          <Shell />
        </AuthProvider>
      </DataProvider>
    </LangProvider>
  )
}
