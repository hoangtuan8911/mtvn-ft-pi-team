import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unseenUpdates } from '../src/lib/updateNotice.js'

const log = [{ id: 'c' }, { id: 'b' }, { id: 'a' }]
test('chưa xem lần nào: chỉ bản mới nhất', () => assert.deepEqual(unseenUpdates(log, null), [{ id: 'c' }]))
test('đã xem bản mới nhất: không hiện', () => assert.deepEqual(unseenUpdates(log, 'c'), []))
test('đã xem bản cũ: hiện các bản mới hơn', () => assert.deepEqual(unseenUpdates(log, 'a'), [{ id: 'c' }, { id: 'b' }]))
test('id lạ: chỉ bản mới nhất', () => assert.deepEqual(unseenUpdates(log, 'zz'), [{ id: 'c' }]))
test('danh sách rỗng', () => assert.deepEqual(unseenUpdates([], null), []))
