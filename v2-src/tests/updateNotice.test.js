import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unseenUpdates } from '../src/lib/updateNotice.js'
import { CHANGELOG } from '../src/changelog.js'

const log = [{ id: '2026-12-19-0930' }, { id: '2026-12-18d' }, { id: '2026-12-18b' }, { id: '2026-12-18a' }]
test('chưa xem lần nào: chỉ mục mới nhất', () => assert.deepEqual(unseenUpdates(log, null), [log[0]]))
test('đã xem mục mới nhất: không hiện', () => assert.deepEqual(unseenUpdates(log, '2026-12-19-0930'), []))
test('chỉ hiện mục chưa xem, không lặp mục cũ', () => assert.deepEqual(unseenUpdates(log, '2026-12-18b'), [log[0], log[1]]))
test('id đã xem không còn trong danh sách (vd 2026-12-18c): vẫn so theo thứ tự', () =>
  assert.deepEqual(unseenUpdates(log, '2026-12-18c'), [log[0], log[1]]))
test('danh sách rỗng', () => assert.deepEqual(unseenUpdates([], null), []))
test('changelog: id không trùng và giảm dần', () => {
  const ids = CHANGELOG.map((e) => e.id)
  assert.equal(new Set(ids).size, ids.length)
  ids.slice(1).forEach((id, i) => assert.ok(ids[i] > id, ids[i] + ' phải lớn hơn ' + id))
})
