// Đăng nhập & phân quyền. Quyền xem/sửa lấy từ Profile gán cho user (không còn perms riêng trên user).
import { normPerms, TAB_PERM, PROFILE_IDS } from '../data/normalize.js'

export const DEFAULT_ADMIN_PIN = 'MTVN2026'

/** Băm mật khẩu FNV-1a 32-bit: lowercase(login) + "#" + pw */
export function hashPw(login, pw) {
  const s = String(login || '').trim().toLowerCase() + '#' + String(pw || '')
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(16)
}

/** Bản cũ nhận cả mật khẩu đã băm lẫn mật khẩu chữ thường (dữ liệu cũ). */
export function pwOk(user, pw) {
  if (!user) return false
  return user.pw === hashPw(user.login, pw) || user.pw === String(pw || '')
}

/** Tìm profile của user; thiếu thì fallback Admin / Field Tech theo role legacy. */
export function profileOf(u, profiles) {
  const list = (profiles && profiles.list) || []
  const hit = list.find((p) => p.id === (u && u.profileId))
  if (hit) return hit
  const fallback = u && u.role === 'admin' ? PROFILE_IDS.admin : PROFILE_IDS.fieldTech
  return list.find((p) => p.id === fallback) || null
}

/**
 * Ghép user + profile → phiên đăng nhập: role (admin|user), perms từ profile.
 * profiles thiếu / chưa tải: tạm dùng role + perms legacy trên user.
 */
export function resolveFromProfile(u, profiles) {
  if (!u || !u.login) return null
  const pf = profileOf(u, profiles)
  const isAdmin = !!(pf && pf.isAdmin) || (!pf && u.role === 'admin')
  return {
    login: u.login,
    name: u.name || u.login,
    role: isAdmin ? 'admin' : 'user',
    profileId: (pf && pf.id) || u.profileId || '',
    profileName: (pf && pf.name) || '',
    perms: normPerms(pf ? pf.perms : u.perms),
  }
}

/** Gói phiên (đã resolve hoặc đã có sẵn role/perms). */
export function packSession(u) {
  if (!u) return null
  return {
    login: u.login,
    name: u.name,
    role: u.role === 'admin' ? 'admin' : 'user',
    profileId: u.profileId || '',
    profileName: u.profileName || '',
    perms: normPerms(u.perms),
  }
}

/** Quyền sửa: PIN admin → mọi quyền; role admin → mọi quyền; còn lại theo perms[key].edit */
export function canEdit(sess, pin, key) {
  if (pin) return true
  if (!sess || !sess.login) return false
  if (sess.role === 'admin') return true
  const e = sess.perms && sess.perms[key]
  return !!(e && (e.edit === true || e === true))
}

/** Quyền xem tab: khách chỉ thấy Tổng quan và Gợi ý; Cài đặt cần đăng nhập và luôn hiện.
 *  Admin cũng theo cột "Hiện" của mình (để ẩn bớt tab cho gọn); quyền sửa của admin không đổi. */
export function canShow(sess, pin, tabId) {
  if (pin) return true
  if (tabId === 'settings') return !!(sess && sess.login)
  if (!sess || !sess.login) return tabId === 'dashboard' || tabId === 'suggest'
  const key = TAB_PERM[tabId]
  if (!key) return true
  const e = sess.perms && sess.perms[key]
  if (e && typeof e === 'object') return e.show !== false
  return true
}

/** User trong danh sách (có thể chưa resolve): admin → true; không thì theo perms.show (đã resolve từ profile nếu truyền profiles). */
export function userCanAccess(user, key, profiles) {
  if (!user || !user.login) return false
  const u = profiles ? resolveFromProfile(user, profiles) : user
  if (!u) return false
  if (u.role === 'admin') return true
  const e = u.perms && u.perms[key]
  if (e && typeof e === 'object') return e.show !== false
  return true
}

export const whoName = (sess) => (sess && (sess.name || sess.login)) || 'user'
