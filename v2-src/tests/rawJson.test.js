import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rawJsonParts } from '../src/lib/rawJson.js'

const join = (leaves) => JSON.parse(rawJsonParts(leaves).join(''))

test('ghép nhánh thường và nhánh lồng (backups/hist/*) thành đúng cây', () => {
  const got = join([
    ['cfg', '{"_json":"{\\"a\\":1}"}'],
    ['backups/latest', '{"_json":"x"}'],
    ['backups/hist/2026_1', '{"_json":"h1"}'],
    ['backups/hist/2026_2', '{"_json":"h2"}'],
  ])
  assert.deepEqual(got, {
    cfg: { _json: '{"a":1}' },
    backups: { latest: { _json: 'x' }, hist: { '2026_1': { _json: 'h1' }, '2026_2': { _json: 'h2' } } },
  })
})

test('bỏ nhánh rỗng (null), giá trị đơn giản vẫn giữ', () => {
  assert.deepEqual(join([['a', 'null'], ['b', '5'], ['c', '"chữ"']]), { b: 5, c: 'chữ' })
})

test('khóa có ký tự đặc biệt vẫn ra JSON hợp lệ', () => {
  assert.deepEqual(join([['k"1', '1']]), { 'k"1': 1 })
})

test('không có gì thì ra {}', () => {
  assert.deepEqual(join([]), {})
})

import { histStats } from '../src/lib/rawJson.js'

test('histStats: đếm số bản, bản đầu/cuối, số bản trong 24 giờ', () => {
  const now = Date.parse('2026-12-18T15:00:00Z')
  const s = histStats(['2026-12-18T12:46:09_123Z', '2025-03-01T08:00:00_000Z', '2026-12-17T16:00:00_000Z', 'rác'], now)
  assert.equal(s.count, 4)
  assert.equal(s.first.toISOString(), '2025-03-01T08:00:00.000Z')
  assert.equal(s.last.toISOString(), '2026-12-18T12:46:09.123Z')
  assert.equal(s.recent, 2)
})

test('histStats: không có bản nào', () => {
  assert.deepEqual(histStats([]), { count: 0, first: null, last: null, recent: 0 })
})

import { histToDelete } from '../src/lib/rawJson.js'

test('histToDelete: giữ N bản mới nhất, xóa phần còn lại, khóa lạ thì không xóa', () => {
  const keys = ['2026-12-18T12:00:00_000Z', 'rác', '2025-01-01T00:00:00_000Z', '2026-12-17T00:00:00_000Z', '2026-12-18T13:00:00_000Z']
  assert.deepEqual(histToDelete(keys, 2), ['2026-12-17T00:00:00_000Z', '2025-01-01T00:00:00_000Z'])
  assert.deepEqual(histToDelete(keys, 10), [])
})
