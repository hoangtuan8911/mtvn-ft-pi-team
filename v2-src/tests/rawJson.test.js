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
