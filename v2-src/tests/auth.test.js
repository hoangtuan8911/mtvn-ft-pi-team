import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register(
  'data:text/javascript,' +
    encodeURIComponent(
      `export async function load(u, c, n) { return u.endsWith('.json') ? n(u, { ...c, importAttributes: { type: 'json' } }) : n(u, c) }`,
    ),
)

const { canShow, canEdit, packSession, resolveFromProfile, userCanAccess } = await import('../src/lib/auth.js')
const { DEFAULT_PROFILES, PROFILE_IDS, normProfiles } = await import('../src/data/normalize.js')

const profiles = normProfiles({ list: DEFAULT_PROFILES.map((p) => ({ ...p, perms: { ...p.perms } })) })

test('admin: tab ẩn khi bỏ "Hiện", vẫn sửa được, Cài đặt luôn hiện', () => {
  const pf = { ...profiles, list: profiles.list.map((p) => (p.id === PROFILE_IDS.admin ? { ...p, perms: { ...p.perms, kpi: { show: false, edit: false } } } : p)) }
  const s = resolveFromProfile({ login: 'nick', name: 'Nick', profileId: PROFILE_IDS.admin }, pf)
  assert.equal(canShow(s, false, 'kpi'), false)
  assert.equal(canShow(s, false, 'dashboard'), true)
  assert.equal(canShow(s, false, 'settings'), true)
  assert.equal(canEdit(s, false, 'kpi'), true)
})

test('admin: mọi tab Hiện → thấy đủ tab', () => {
  const s = resolveFromProfile({ login: 'a', name: 'A', profileId: PROFILE_IDS.admin }, profiles)
  for (const t of ['dashboard', 'assess', 'suggest', 'progress', 'actions', 'kpi', 'jobnote', 'issues', 'pendingjobs', 'sharepoint', 'conversation', 'settings'])
    assert.equal(canShow(s, false, t), true, t)
})

test('Field Tech: pending sửa được, assess không, kpi ẩn', () => {
  const s = resolveFromProfile({ login: 'nick', name: 'Nick', profileId: PROFILE_IDS.fieldTech }, profiles)
  assert.equal(s.role, 'user')
  assert.equal(canEdit(s, false, 'pending'), true)
  assert.equal(canEdit(s, false, 'assess'), false)
  assert.equal(canShow(s, false, 'kpi'), false)
  assert.equal(canShow(s, false, 'dashboard'), true)
})

test('S&D: chấm điểm / tiến độ / PDCA / KPI sửa được', () => {
  const s = resolveFromProfile({ login: 'sd', name: 'SD', profileId: PROFILE_IDS.sd }, profiles)
  assert.equal(canEdit(s, false, 'assess'), true)
  assert.equal(canEdit(s, false, 'progress'), true)
  assert.equal(canEdit(s, false, 'pdca'), true)
  assert.equal(canEdit(s, false, 'kpi'), true)
  assert.equal(canEdit(s, false, 'pending'), false)
})

test('userCanAccess theo profile', () => {
  const u = { login: 'nick', profileId: PROFILE_IDS.fieldTech }
  assert.equal(userCanAccess(u, 'pending', profiles), true)
  assert.equal(userCanAccess(u, 'kpi', profiles), false)
})

test('đăng nhập bằng PIN admin: thấy tất cả', () => {
  assert.equal(canShow(null, true, 'kpi'), true)
})

test('packSession giữ profileId', () => {
  const s = packSession({ login: 'a', name: 'A', role: 'user', profileId: 'pf_x', perms: {} })
  assert.equal(s.profileId, 'pf_x')
})
