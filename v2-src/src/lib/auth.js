// Đăng nhập & phân quyền — giống hệt bản cũ để tài khoản cũ dùng được.
import { normPerms, TAB_PERM } from '../data/normalize.js'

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

export function packSession(u) {
  return { login: u.login, name: u.name, role: u.role, perms: normPerms(u.perms) }
}

/** Quyền sửa: đăng nhập PIN admin → mọi quyền; admin → mọi quyền; còn lại theo perms[key].edit */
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

export function userCanAccess(user, key) {
  if (!user || !user.login) return false
  if (user.role === 'admin') return true
  const e = user.perms && user.perms[key]
  if (e && typeof e === 'object') return e.show !== false
  return true
}

export const whoName = (sess) => (sess && (sess.name || sess.login)) || 'user'
