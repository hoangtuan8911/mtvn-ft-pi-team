// Test logic tab Tiến độ (src/lib/progress.js)
import test from 'node:test'
import assert from 'node:assert/strict'
import { memberAvg, teamAvg, delta, r1, removeSession } from '../src/lib/progress.js'

const scores = {
  s1: { Ann: { a: 4, b: 6, 'attitude||x': 10 }, Bob: { a: '8' } },
  s2: { Ann: { a: 6, b: '' } },
}

test('memberAvg: chỉ tính các skill keys được chọn (bỏ thái độ, bỏ ô trống)', () => {
  assert.equal(memberAvg(scores, 's1', 'Ann', ['a', 'b']), 5)
  assert.equal(memberAvg(scores, 's2', 'Ann', ['a', 'b']), 6)
  assert.equal(memberAvg(scores, 's2', 'Bob', ['a']), null)
})

test('teamAvg: TB các điểm TB từng người, bỏ người chưa có điểm', () => {
  assert.equal(teamAvg(scores, 's1', ['Ann', 'Bob'], ['a', 'b']), 6.5)
  assert.equal(teamAvg(scores, 's2', ['Ann', 'Bob'], ['a']), 6)
  assert.equal(teamAvg(scores, 'nope', ['Ann'], ['a']), null)
})

test('delta: tăng / giảm / đứng yên (ngưỡng 0.05)', () => {
  assert.equal(delta(5, 6).dir, 'up')
  assert.equal(delta(6, 5).dir, 'down')
  assert.equal(delta(5, 5.04).dir, 'flat')
  assert.equal(delta(null, 5), null)
  assert.equal(r1(6.666), 6.7)
})

test('removeSession: xóa đợt khỏi sessions và điểm khỏi scores, không sửa dữ liệu cũ', () => {
  const sessions = [{ id: 's1' }, { id: 's2' }]
  const out = removeSession(sessions, scores, 's1')
  assert.deepEqual(out.sessions, [{ id: 's2' }])
  assert.deepEqual(Object.keys(out.scores), ['s2'])
  assert.equal(sessions.length, 2)
  assert.ok(scores.s1)
})
