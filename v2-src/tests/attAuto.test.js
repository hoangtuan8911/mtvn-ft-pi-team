import { test } from 'node:test'
import assert from 'node:assert/strict'
import { flattenSkills } from '../src/data/normalize.js'
import { skillProScore, commScore, attScores } from '../src/lib/attAuto.js'

const skills = {
  MD: {
    Basic: { Inst: ['Lắp máy', 'Đào tạo khách hàng'] },
    Advance: { Trouble: ['Tìm lỗi'] },
    Expert: { Lead: ['Tư vấn khách hàng'] },
  },
}
const comm = { 'MD||Basic||Inst||Đào tạo khách hàng': true, 'MD||Expert||Lead||Tư vấn khách hàng': true }
const flat = flattenSkills(skills, {}, comm)

test('Chuyên môn skill: hệ số theo level, level chưa chấm = 0, bỏ skill Giao tiếp', () => {
  const sc = { Nick: { 'MD||Basic||Inst||Lắp máy': 9, 'MD||Basic||Inst||Đào tạo khách hàng': 1 } }
  assert.equal(skillProScore(sc, 'Nick', flat), 0.2 * 9) // Advance, Expert chưa chấm → 0; skill Giao tiếp không tính
  sc.Nick['MD||Advance||Trouble||Tìm lỗi'] = 8
  assert.ok(Math.abs(skillProScore(sc, 'Nick', flat) - (0.2 * 9 + 0.3 * 8)) < 1e-9)
  assert.equal(skillProScore({}, 'Nick', flat), null) // chưa chấm gì
  assert.equal(skillProScore({ Nick: { 'MD||Expert||Lead||Tư vấn khách hàng': 9 } }, 'Nick', flat), null) // chỉ có skill Giao tiếp
})

test('Job communication: 0.6×Expert + 0.4×phần còn lại, phần chưa chấm = 0, chưa chấm gì thì trống', () => {
  assert.ok(Math.abs(commScore({ Nick: { 'MD||Basic||Inst||Đào tạo khách hàng': 6, 'MD||Expert||Lead||Tư vấn khách hàng': 8 } }, 'Nick', flat) - (0.6 * 8 + 0.4 * 6)) < 1e-9)
  assert.ok(Math.abs(commScore({ Nick: { 'MD||Basic||Inst||Đào tạo khách hàng': 9 } }, 'Nick', flat) - 0.4 * 9) < 1e-9)
  assert.equal(commScore({ Nick: { 'MD||Basic||Inst||Lắp máy': 9 } }, 'Nick', flat), null)
})

test('attScores gộp mục chấm tay và 2 dòng tự tính', () => {
  const r = attScores({ Nick: { 'attitude||speed': 7, 'MD||Basic||Inst||Lắp máy': 10 } }, 'Nick', [{ id: 'speed' }, { id: 'docs' }], flat)
  assert.deepEqual(r, { speed: 7, docs: null, auto_skill: 2, auto_comm: null })
})

test('Đổi tên / xóa skill thì nhãn Giao tiếp đi theo (dùng chung hàm với skillCat2)', async () => {
  const { renameSkill, deleteSkill } = await import('../src/lib/settings.js')
  const moved = renameSkill(skills, comm, 'MD', 'Basic', 'Inst', 'Đào tạo khách hàng', 'Training khách hàng').skillCat2
  assert.equal(moved['MD||Basic||Inst||Training khách hàng'], true)
  assert.equal(moved['MD||Basic||Inst||Đào tạo khách hàng'], undefined)
  assert.equal(deleteSkill(skills, comm, 'MD', 'Expert', 'Lead', 'Tư vấn khách hàng').skillCat2['MD||Expert||Lead||Tư vấn khách hàng'], undefined)
})
