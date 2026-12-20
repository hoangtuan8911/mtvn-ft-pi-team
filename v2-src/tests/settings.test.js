// Test logic tab Cài đặt: node --test tests/settings.test.js
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

// normalize.js import file JSON không kèm "with { type: 'json' }" (Vite chấp nhận, Node thì không) → thêm thuộc tính khi chạy test.
register(
  'data:text/javascript,' +
    encodeURIComponent(
      `export async function load(u, c, n) { return u.endsWith('.json') ? n(u, { ...c, importAttributes: { type: 'json' } }) : n(u, c) }`,
    ),
)
const S = await import('../src/lib/settings.js')
const { hashPw, pwOk, resolveFromProfile, canEdit, canShow } = await import('../src/lib/auth.js')
const { normUsers, normProfiles, PERM_KEYS, DEFAULT_ATT_ITEMS, PROFILE_IDS, defaultProfileId } = await import('../src/data/normalize.js')
const { backupFromData, dataFromBackup } = await import('../src/data/collections.js')
const { makeTeamDemo } = await import('../src/data/demo/team.js')

const users = () => normUsers(makeTeamDemo().app_users)
const profiles = () => normProfiles(makeTeamDemo().profiles)

test('đổi mật khẩu của tôi: kiểm tra mật khẩu cũ, lưu dạng băm hashPw', () => {
  const u = users()
  assert.equal(S.changeOwnPassword(u, 'nick', 'sai', 'abcd', 'abcd').error, 'Mật khẩu hiện tại không đúng')
  assert.equal(S.changeOwnPassword(u, 'nick', 'demo', 'abc', 'abc').error, 'Mật khẩu mới tối thiểu 4 ký tự')
  assert.equal(S.changeOwnPassword(u, 'nick', 'demo', 'abcd', 'abce').error, 'Xác nhận mật khẩu không khớp')
  const r = S.changeOwnPassword(u, 'nick', 'demo', 'moi12', 'moi12')
  const g = r.users.list.find((x) => x.login === 'nick')
  assert.equal(g.pw, hashPw('nick', 'moi12'))
  assert.ok(pwOk(g, 'moi12'))
  assert.ok(r.users.rev > 0)
  assert.equal(u.list.find((x) => x.login === 'nick').pw, hashPw('nick', 'demo'), 'không sửa dữ liệu gốc')
})

test('admin reset mật khẩu theo id', () => {
  const r = S.adminResetPassword(users(), 'u2', 'pass1', 'pass1')
  assert.equal(r.users.list.find((x) => x.id === 'u2').pw, hashPw('nick', 'pass1'))
  assert.equal(S.adminResetPassword(users(), 'u9', 'pass1', 'pass1').error, 'Chọn user cần reset')
})

test('profiles rỗng → seed 3 mặc định đúng id + ma trận', () => {
  const p = normProfiles({ list: [] })
  assert.deepEqual(p.list.map((x) => x.id).sort(), [PROFILE_IDS.admin, PROFILE_IDS.fieldTech, PROFILE_IDS.sd].sort())
  const ft = p.list.find((x) => x.id === PROFILE_IDS.fieldTech)
  assert.deepEqual(ft.perms.pending, { show: true, edit: true })
  assert.deepEqual(ft.perms.assess, { show: false, edit: false })
  assert.equal(p.list.find((x) => x.id === PROFILE_IDS.admin).isAdmin, true)
})

test('migrate: user không có profileId — admin→pf_admin, còn lại→pf_field_tech', () => {
  const raw = { list: [{ id: 'a', login: 'a', role: 'admin', pw: 'x' }, { id: 'b', login: 'b', role: 'user', pw: 'y' }] }
  const u = normUsers(raw)
  assert.equal(u.list[0].profileId, '')
  assert.equal(defaultProfileId(u.list[0]), PROFILE_IDS.admin)
  assert.equal(defaultProfileId(u.list[1]), PROFILE_IDS.fieldTech)
})

test('sửa quyền trên profile: bật Sửa → Hiện; tắt Hiện → tắt Sửa', () => {
  let p = profiles()
  let r = S.toggleProfilePerm(p, PROFILE_IDS.fieldTech, 'kpi', 'edit')
  p = r.profiles
  assert.deepEqual(p.list.find((x) => x.id === PROFILE_IDS.fieldTech).perms.kpi, { show: true, edit: true })
  r = S.toggleProfilePerm(p, PROFILE_IDS.fieldTech, 'kpi', 'show')
  assert.deepEqual(r.profiles.list.find((x) => x.id === PROFILE_IDS.fieldTech).perms.kpi, { show: false, edit: false })
  const perms = r.profiles.list.find((x) => x.id === PROFILE_IDS.fieldTech).perms
  assert.deepEqual(Object.keys(perms).sort(), PERM_KEYS.map((k) => k.id).sort())
})

test('tạo / xóa profile; không xóa khi còn user', () => {
  let p = profiles()
  let r = S.addProfile(p, { name: 'Custom' })
  assert.ok(r.profiles.list.some((x) => x.name === 'Custom'))
  p = r.profiles
  const id = p.list.find((x) => x.name === 'Custom').id
  assert.match(S.deleteProfile(p, users(), PROFILE_IDS.fieldTech).error, /Còn \d+ tài khoản/)
  r = S.deleteProfile(p, users(), id)
  assert.ok(!r.profiles.list.some((x) => x.id === id))
})

test('tạo user + gán profile; login trùng lỗi; Field Tech quyền đúng', () => {
  const p = profiles()
  let u = users()
  assert.equal(S.addUser(u, p, { login: 'nick', name: 'X', pw: 'abcd', profileId: PROFILE_IDS.sd }).error, 'Tên đăng nhập đã có')
  assert.equal(S.addUser(u, p, { login: 'bob', name: 'Bob', pw: 'abc', profileId: PROFILE_IDS.sd }).error, 'Mật khẩu mới tối thiểu 4 ký tự')
  let r = S.addUser(u, p, { login: 'bob', name: 'Bob', pw: 'abcd', profileId: PROFILE_IDS.sd })
  u = r.users
  const bob = u.list.find((x) => x.login === 'bob')
  assert.equal(bob.profileId, PROFILE_IDS.sd)
  assert.equal(bob.pw, hashPw('bob', 'abcd'))
  r = S.setUserProfile(u, p, bob.id, PROFILE_IDS.fieldTech)
  const sess = resolveFromProfile(r.users.list.find((x) => x.id === bob.id), p)
  assert.equal(canEdit(sess, false, 'pending'), true)
  assert.equal(canShow(sess, false, 'kpi'), false)
  r = S.deleteUser(r.users, bob.id)
  assert.ok(!r.users.list.some((x) => x.login === 'bob'))
})

test('đổi PIN admin', () => {
  assert.equal(S.changePin('MTVN2026', 'x', '1234', '1234').error, 'PIN hiện tại không đúng')
  assert.equal(S.changePin('MTVN2026', 'MTVN2026', '12', '12').error, 'PIN phải ít nhất 4 ký tự')
  assert.equal(S.changePin('MTVN2026', 'MTVN2026', '1234', '1234').pin, '1234')
})

test('cây kỹ năng: đổi tên / xóa nhóm kéo theo skillCat2', () => {
  const skills = { MD: { Basic: { Safety: ['A', 'B'] }, Advance: {}, Expert: {} } }
  const c2 = { 'MD||Basic||Safety||A': 'Lý thuyết', 'X||Basic||Y||Z': 'giữ' }
  let r = S.renameCategory(skills, c2, 'MD', 'Basic', 'Safety', 'An toàn')
  assert.deepEqual(r.skills.MD.Basic, { 'An toàn': ['A', 'B'] })
  assert.equal(r.skillCat2['MD||Basic||An toàn||A'], 'Lý thuyết')
  assert.equal(skills.MD.Basic.Safety.length, 2, 'không sửa dữ liệu gốc')
  r = S.renameSkill(r.skills, r.skillCat2, 'MD', 'Basic', 'An toàn', 'A', 'A2')
  assert.equal(r.skillCat2['MD||Basic||An toàn||A2'], 'Lý thuyết')
  r = S.deleteSbu(r.skills, r.skillCat2, 'MD')
  assert.deepEqual(r.skills, {})
  assert.deepEqual(r.skillCat2, { 'X||Basic||Y||Z': 'giữ' })
  r = S.addSbu({}, {}, 'Vision')
  assert.deepEqual(r.skills.Vision, { Basic: {}, Advance: {}, Expert: {} })
  r = S.addCategory(r.skills, r.skillCat2, 'Vision', 'Basic', 'Cam')
  r = S.addSkill(r.skills, r.skillCat2, 'Vision', 'Basic', 'Cam', 'Focus')
  r = S.addSkill(r.skills, r.skillCat2, 'Vision', 'Basic', 'Cam', 'Focus')
  assert.deepEqual(r.skills.Vision.Basic.Cam, ['Focus'])
  assert.equal(S.countSkills(r.skills), 1)
})

test('thành viên và mục thái độ', () => {
  assert.deepEqual(S.addMember(['A'], ' B '), ['A', 'B'])
  assert.deepEqual(S.addMember(['A'], 'A'), ['A'])
  assert.deepEqual(S.removeMember(['A', 'B'], 'A'), ['B'])
  const att = S.setAttField(DEFAULT_ATT_ITEMS, DEFAULT_ATT_ITEMS[0].id, 'label', 'Mới')
  assert.equal(att[0].label, 'Mới')
  assert.equal(att.length, DEFAULT_ATT_ITEMS.length)
})

test('sao lưu → khôi phục ra cùng dữ liệu', () => {
  const d = dataFromBackup({ ...makeTeamDemo(), pending_jobs: { jobs: [{ id: 'j1', wo: 'WO1' }] }, kpis: [{ id: 'k1' }] })
  const file = JSON.parse(JSON.stringify(backupFromData(d)))
  assert.ok(S.backupWorth(file))
  const sum = S.backupSummary(file)
  assert.equal(sum.users, 2)
  assert.equal(sum.wo, 1)
  assert.ok(sum.scores > 0)
  // khôi phục vào một kho trống
  const empty = dataFromBackup({})
  const { entries, usersSkipped } = S.restorePlan(file, empty.app_users)
  assert.equal(usersSkipped, false)
  const restored = { ...empty }
  entries.forEach(([k, v]) => (restored[k] = v))
  ;['cfg', 'sessions', 'scores', 'kpis', 'pending_jobs', 'app_users', 'quan_sat'].forEach((k) => assert.deepEqual(restored[k], d[k], k))
  assert.ok(/^mtvn-ft-pi-backup-\d{4}-\d{2}-\d{2}-/.test(S.backupFileName(file)))
})

test('khôi phục không làm mất user khi file có ít user hơn hiện tại', () => {
  const file = { cfg: { members: ['A'] }, app_users: { list: [{ login: 'x', pw: '1' }] } }
  const { entries, usersSkipped } = S.restorePlan(file, users())
  assert.equal(usersSkipped, true)
  assert.ok(!entries.some(([k]) => k === 'app_users'))
  assert.ok(!S.backupWorth({ cfg: { members: [] } }))
})

test('Excel: đọc 2nd Category và cấu trúc skill', () => {
  const rows = [
    ['SBU', 'Level', 'Category', '2nd Category', 'Skill', 'Ace', '', 'Ben'],
    ['MD', 'Basic', 'Safety', 'Lý thuyết', 'LOTO', '7', '', '8,5'],
    ['Attitude', '—', 'Behaviour', '', 'Đúng giờ', 9, '', ''],
  ]
  const st = S.importSkillStructure([{ name: 'Sheet1', rows }])
  assert.deepEqual(st.skills, { MD: { Basic: { Safety: ['LOTO'] } } })
  assert.deepEqual(st.skillCat2, { 'MD||Basic||Safety||LOTO': 'Lý thuyết' })
  assert.deepEqual(st.members, ['Ace', 'Ben'])
  assert.equal(S.importSkillStructure([{ name: 'Sessions', rows }]).error, 'Không tìm thấy sheet dữ liệu trong file Excel.')
})

test('Chấm nhanh: thêm skill mới, không trùng skill cùng SBU (bỏ hoa/thường, dấu, khoảng trắng)', () => {
  const skills = { 'X-ray': { Basic: { Installation: ['Đấu điện nguồn'] }, Advance: {} }, TNL: { Basic: {} } }
  assert.deepEqual(S.findSameSkill(skills, 'X-ray', '  dau   DIEN nguồn '), { sbu: 'X-ray', lvl: 'Basic', cat: 'Installation', item: 'Đấu điện nguồn' })
  assert.equal(S.findSameSkill(skills, 'TNL', 'Đấu điện nguồn'), null) // SBU khác: được thêm
  assert.equal(S.findSameSkill(skills, 'X-ray', ''), null)
  const same = S.addNewSkill(skills, {}, 'X-ray', 'Advance', 'Mới', 'đấu điện nguồn')
  assert.equal(same.skills, skills) // trùng → không đổi
  const r = S.addNewSkill(skills, {}, 'X-ray', 'Advance', ' Hiệu chuẩn ', ' Hiệu chuẩn detector ')
  assert.deepEqual(r.skills['X-ray'].Advance, { 'Hiệu chuẩn': ['Hiệu chuẩn detector'] })
  assert.deepEqual(skills['X-ray'].Advance, {}) // không sửa cây cũ
  const r2 = S.addNewSkill(r.skills, {}, 'X-ray', 'Basic', 'Installation', 'Cân chỉnh băng tải')
  assert.deepEqual(r2.skills['X-ray'].Basic.Installation, ['Đấu điện nguồn', 'Cân chỉnh băng tải'])
})

test('Chấm nhanh: gợi ý skill theo từ khóa, ưu tiên cùng nhóm', () => {
  const { flattenSkills } = { flattenSkills: (sk) => Object.entries(sk).flatMap(([sbu, L]) => Object.entries(L).flatMap(([lvl, C]) => Object.entries(C).flatMap(([cat, it]) => it.map((item) => ({ sbu, lvl, cat, item, key: [sbu, lvl, cat, item].join('||') }))))) }
  const flat = flattenSkills({
    'X-ray': { Basic: { Installation: ['Đấu điện nguồn', 'Cân chỉnh băng tải'], 'Preventive Maintenance': ['Thay băng tải'] } },
    TNL: { Basic: { Installation: ['Thay băng tải TNL'] } },
  })
  const r = S.searchSkills(flat, 'bang tai', { sbu: 'X-ray', lvl: 'Basic', cat: 'Preventive Maintenance' })
  assert.deepEqual(r.map((s) => s.item), ['Thay băng tải', 'Cân chỉnh băng tải', 'Thay băng tải TNL'])
  assert.deepEqual(S.searchSkills(flat, 'a'), []) // từ quá ngắn
  // hòa điểm: đúng cả dấu đứng trước
  const f2 = flattenSkills({ X: { B: { C: ['Test bằng card', 'Thay băng tải'] } } })
  assert.deepEqual(S.searchSkills(f2, 'băng').map((s) => s.item), ['Thay băng tải', 'Test bằng card'])
  assert.deepEqual(S.searchSkills(flat, 'dien').map((s) => s.item), ['Đấu điện nguồn'])
  // có skill chứa đủ mọi từ → chỉ hiện những skill đó
  const f3 = flattenSkills({ X: { B: { C: ['Cấu hình thông số máy (độ nhạy, tần số)', 'Kiểm tra động cơ'] } } })
  assert.deepEqual(S.searchSkills(f3, 'Độ nhạy').map((s) => s.item), ['Cấu hình thông số máy (độ nhạy, tần số)'])
  // filterBySearch: giữ thứ tự, ô trống giữ cả danh sách
  assert.deepEqual(S.filterBySearch(flat, 'bang tai').map((s) => s.item), ['Cân chỉnh băng tải', 'Thay băng tải', 'Thay băng tải TNL'])
  assert.equal(S.filterBySearch(flat, ' a ').length, flat.length)
})
