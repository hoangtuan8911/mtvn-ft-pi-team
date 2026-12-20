// Thử hiển thị mọi tab + cả khung app bằng dữ liệu mẫu, không cần trình duyệt.
// Chạy: npm run smoke   (dùng Vite SSR để nạp file .jsx)
// Thử với file sao lưu thật: DATA_FILE=/đường/dẫn/backup.json npm run smoke (file này KHÔNG đưa vào repo)
// Với mỗi vai (khách / admin / nick) render từng tab; lỗi hoặc cảnh báo React → báo FAIL.
import { createServer } from 'vite'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { readFileSync } from 'node:fs'

const store = {}
globalThis.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => (store[k] = String(v)),
  removeItem: (k) => delete store[k],
}
globalThis.window ??= globalThis
globalThis.location ??= { hash: '', search: '' }
globalThis.history ??= { replaceState() {}, pushState() {} }

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const load = (p) => vite.ssrLoadModule(p)
let failed = 0
const warns = []
const origErr = console.error
console.error = (...a) => warns.push(a.map(String).join(' '))

try {
  const { makeDemo } = await load('/src/data/demo.js')
  const { LangProvider } = await load('/src/i18n/i18n.jsx')
  const { DataProvider } = await load('/src/data/DataContext.jsx')
  const { AuthProvider } = await load('/src/lib/AuthContext.jsx')
  const { resolveFromProfile } = await load('/src/lib/auth.js')
  const { NavCtx } = await load('/src/lib/NavContext.jsx')
  const { TABS } = await load('/src/tabs/registry.js')
  const App = (await load('/src/App.jsx')).default
  const h = React.createElement
  const demo = process.env.DATA_FILE ? JSON.parse(readFileSync(process.env.DATA_FILE, 'utf8')) : makeDemo()
  const users = demo.app_users.list || demo.app_users
  const profiles = demo.profiles || { list: [] }

  // SSR không chạy useEffect → session phải đã resolve quyền từ profile
  const roles = [['khách', null], ...users.map((u) => [u.login, resolveFromProfile(u, profiles)])]
  const names = { dashboard: 'Dashboard', assess: 'Assess', suggest: 'Suggest', progress: 'Progress',
    pendingjobs: 'PendingJobs', jobnote: 'JobNote', issues: 'Issues', sharepoint: 'Sharepoint', conversation: 'Conversation',
    actions: 'Pdca', kpi: 'Kpi', settings: 'Settings' }

  for (const [role, sess] of roles) {
    sess ? (store.v2_sess = JSON.stringify(sess)) : delete store.v2_sess
    for (const id of Object.keys(TABS)) {
      const Tab = (await load(`/src/tabs/${names[id]}.jsx`)).default
      warns.length = 0
      try {
        const html = renderToString(
          h(LangProvider, null, h(DataProvider, { demo }, h(AuthProvider, null,
            h(NavCtx.Provider, { value: { tab: id, go: () => {}, focus: null } }, h(Tab))))),
        )
        const bad = warns.filter((w) => !/useLayoutEffect|width\(0\) and height\(0\)/.test(w))
        if (bad.length) throw new Error(bad[0].slice(0, 300))
        console.log(`ok   ${role.padEnd(6)} ${id.padEnd(13)} ${String(html.length).padStart(7)} ký tự`)
      } catch (e) {
        failed++
        console.log(`FAIL ${role.padEnd(6)} ${id.padEnd(13)} ${e.message}`)
      }
    }
    // cả khung app (header, menu, tab mặc định)
    warns.length = 0
    try {
      renderToString(h(App, { demo }))
      console.log(`ok   ${role.padEnd(6)} App`)
    } catch (e) {
      failed++
      console.log(`FAIL ${role.padEnd(6)} App ${e.message}`)
    }
  }
} finally {
  console.error = origErr
  await vite.close()
}
console.log(failed ? `\n${failed} lỗi` : '\nTất cả đều hiển thị được')
process.exit(failed ? 1 : 0)
