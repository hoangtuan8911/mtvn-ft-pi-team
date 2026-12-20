// Phiên đăng nhập. Tài khoản lấy từ app_users; quyền xem/sửa lấy từ profiles.
import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'
import { useData } from '../data/DataContext.jsx'
import { normUsers, normProfiles, defaultProfileId } from '../data/normalize.js'
import { hashPw, pwOk, packSession, resolveFromProfile, canEdit, canShow } from './auth.js'

const AuthCtx = createContext(null)
const KEY = 'v2_sess'

function loadSess() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (s && s.login) return packSession(s)
  } catch {}
  return null
}
function storeSess(s) {
  try {
    s ? localStorage.setItem(KEY, JSON.stringify(packSession(s))) : localStorage.removeItem(KEY)
  } catch {}
}

export function AuthProvider({ children }) {
  const { data, save, source, loaded } = useData()
  const users = data.app_users
  const profiles = data.profiles
  const [sess, setSess] = useState(loadSess)
  const isAdmin = !!(sess && sess.role === 'admin')
  const migrated = useRef(false)
  const cloudReady = source !== 'cloud' || (loaded.includes('profiles') && loaded.includes('app_users'))

  // Seed profile mặc định + gán profileId cho user cũ (một lần khi đã tải xong từ cloud / demo).
  useEffect(() => {
    if (migrated.current || !cloudReady) return
    if (source !== 'cloud' && source !== 'demo') return
    migrated.current = true
    let nextProfiles = profiles
    let profilesChanged = false
    let usersChanged = false
    // Cloud chưa có profiles → norm đã seed trong bộ nhớ; ghi lên cloud để lần sau còn.
    if (source === 'cloud' && !profiles.rev) {
      nextProfiles = normProfiles({ list: profiles.list, rev: Date.now() })
      profilesChanged = true
    }
    const mapped = users.list.map((u) => {
      const pid = u.profileId || defaultProfileId(u)
      if (pid === u.profileId) return u
      usersChanged = true
      const pf = nextProfiles.list.find((p) => p.id === pid)
      return { ...u, profileId: pid, role: pf && pf.isAdmin ? 'admin' : u.role === 'admin' ? 'admin' : 'user' }
    })
    if (profilesChanged) save('profiles', nextProfiles)
    if (usersChanged) save('app_users', normUsers({ list: mapped, rev: Date.now() }))
  }, [source, cloudReady, profiles, users, save])

  // Đồng bộ quyền khi user / profile đổi; user bị xóa → đăng xuất.
  useEffect(() => {
    if (!sess || !users.list.length) return
    const u = users.list.find((x) => x.login === sess.login)
    if (!u) {
      storeSess(null)
      setSess(null)
      return
    }
    const next = resolveFromProfile(u, profiles)
    if (JSON.stringify(next) !== JSON.stringify(packSession(sess))) {
      storeSess(next)
      setSess(next)
    }
  }, [users, profiles, sess])

  const login = useCallback(
    async (loginName, pw) => {
      const lg = String(loginName || '').trim().toLowerCase()
      if (!lg) return 'Nhập tên đăng nhập'
      if (!pw) return 'Nhập mật khẩu'
      if (!users.list.length) return 'Chưa tải được danh sách tài khoản'
      const u = users.list.find((x) => x.login === lg)
      if (!u || !pwOk(u, pw)) return 'Sai tên đăng nhập hoặc mật khẩu'
      // Mật khẩu cũ lưu dạng chữ thường → đổi sang dạng băm (như bản cũ)
      if (u.pw === String(pw)) {
        await save('app_users', normUsers({
          list: users.list.map((x) => (x.id === u.id ? { ...x, pw: hashPw(u.login, pw) } : x)),
          rev: Date.now(),
        }))
      }
      const s = resolveFromProfile(u, profiles)
      storeSess(s)
      setSess(s)
      return ''
    },
    [users, profiles, save],
  )

  /** Admin đặt lại mật khẩu cho một tài khoản (cần tài khoản + mật khẩu admin). */
  const resetPassword = useCallback(
    async ({ adminLogin, adminPw, target, newPw }) => {
      const a = users.list.find((x) => x.login === String(adminLogin || '').trim().toLowerCase())
      const aSess = a && resolveFromProfile(a, profiles)
      if (!a || !aSess || aSess.role !== 'admin' || !pwOk(a, adminPw)) return 'Tài khoản admin hoặc mật khẩu không đúng'
      const t = users.list.find((x) => x.login === String(target || '').trim().toLowerCase())
      if (!t) return 'Không có tài khoản này'
      if (!newPw || newPw.length < 4) return 'Mật khẩu mới tối thiểu 4 ký tự'
      await save('app_users', normUsers({
        list: users.list.map((x) => (x.id === t.id ? { ...x, pw: hashPw(t.login, newPw) } : x)),
        rev: Date.now(),
      }))
      return ''
    },
    [users, profiles, save],
  )

  const logout = useCallback(() => {
    storeSess(null)
    setSess(null)
  }, [])

  const value = {
    sess,
    isAdmin,
    users,
    profiles,
    login,
    logout,
    resetPassword,
    can: (key) => canEdit(sess, isAdmin, key),
    canSee: (tabId) => canShow(sess, false, tabId), // admin cũng theo cột "Hiện" của mình
    who: (sess && (sess.name || sess.login)) || 'user',
  }
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)
