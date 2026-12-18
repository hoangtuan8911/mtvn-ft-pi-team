// Test logic tab Gợi ý (src/lib/suggest.js)
import test from 'node:test'
import assert from 'node:assert/strict'
import { numScore, skillTitle, rankBySkill, rankByTotal, weakSkills, groupWeak, trainingPlan, trainingTip, fmtScore } from '../src/lib/suggest.js'

const sk = (sbu, lvl, item, cat2 = '') => ({ sbu, lvl, cat: 'C', cat2, item, key: `${sbu}||${lvl}||C||${item}` })
const A = sk('X-ray', 'Basic', 'Calib')
const B = sk('X-ray', 'Expert', 'Detector', 'HW')
const C = sk('Checkweigher', 'Basic', 'Load cell')
const sc = {
  Ann: { [A.key]: 8, [B.key]: 3, [C.key]: '' },
  Bob: { [A.key]: '6', [B.key]: 5, [C.key]: 2 },
  Cat: {},
}

test('numScore: chuỗi số → số, trống / thiếu → null', () => {
  assert.equal(numScore(sc, 'Bob', A.key), 6)
  assert.equal(numScore(sc, 'Ann', C.key), null)
  assert.equal(numScore(sc, 'Zed', A.key), null)
})

test('skillTitle: thêm SBU · Level khi xem nhiều, thêm 2nd Category nếu có', () => {
  assert.equal(skillTitle(A, false), 'Calib')
  assert.equal(skillTitle(B, true), 'Detector · X-ray · Expert · HW')
})

test('rankBySkill: cao → thấp, bỏ người chưa có điểm', () => {
  assert.deepEqual(rankBySkill(sc, ['Ann', 'Bob', 'Cat'], A.key), [{ name: 'Ann', score: 8 }, { name: 'Bob', score: 6 }])
})

test('rankByTotal: cộng điểm các skill đã chọn', () => {
  const r = rankByTotal(sc, ['Ann', 'Bob', 'Cat'], [A.key, B.key, C.key])
  assert.deepEqual(r.map((x) => [x.name, x.score, x.cnt]), [['Bob', 13, 3], ['Ann', 11, 2]])
})

test('weakSkills / groupWeak: chỉ skill dưới 7, nhóm SBU A→Z rồi theo thứ tự Level', () => {
  const w = weakSkills(sc, 'Bob', [A, B, C])
  assert.deepEqual(w.map((x) => x.score), [2, 5, 6])
  const g = groupWeak(w, ['Basic', 'Advance', 'Expert'])
  assert.deepEqual(g.map((x) => x.sbu), ['Checkweigher', 'X-ray'])
  assert.deepEqual(g[1].levels.map((l) => l.lvl), ['Basic', 'Expert'])
})

test('trainingPlan: người yếu nhất lên đầu, skill nóng đếm số người', () => {
  const p = trainingPlan(sc, ['Ann', 'Bob', 'Cat'], [A, B, C], ['Basic', 'Advance', 'Expert'])
  assert.deepEqual(p.cards.map((c) => c.name), ['Bob', 'Ann'])
  assert.equal(p.totalWeak, 4)
  assert.equal(p.hot[0].key, B.key) // 2 người cùng yếu
  assert.equal(p.hot[0].count, 2)
  assert.equal(p.hot[0].min, 3)
})

test('trainingTip / fmtScore', () => {
  assert.equal(trainingTip(2), 'Training cơ bản')
  assert.equal(trainingTip(6), 'Improve / coaching')
  assert.equal(fmtScore(7), '7')
  assert.equal(fmtScore(7.25), '7.3')
  assert.equal(fmtScore(null), '')
})
