import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normAttItems, DEFAULT_ATT_ITEMS } from '../src/data/normalize.js'
import { addAttItem, findSameAtt } from '../src/lib/settings.js'

test('normAttItems giữ tiêu chí thêm mới sau bộ mặc định', () => {
  const list = normAttItems([...DEFAULT_ATT_ITEMS, { id: 'kl_x', group: 'kl', label: 'Giữ gìn dụng cụ', desc: '' }])
  assert.equal(list.length, DEFAULT_ATT_ITEMS.length + 1)
  assert.deepEqual(list.at(-1), { id: 'kl_x', group: 'kl', label: 'Giữ gìn dụng cụ', desc: '' })
})

test('addAttItem: không thêm trùng tên trong cùng nhóm (bỏ dấu, hoa/thường)', () => {
  const base = normAttItems(DEFAULT_ATT_ITEMS)
  const a = addAttItem(base, 'kl', '  Giữ gìn dụng cụ ', 'kl_1')
  assert.equal(a.length, base.length + 1)
  assert.equal(a.at(-1).label, 'Giữ gìn dụng cụ')
  assert.equal(addAttItem(a, 'kl', 'giu gin dung cu', 'kl_2'), a)
  assert.equal(findSameAtt(base, 'kl', 'sop & safety').id, 'kl_sop')
  assert.equal(addAttItem(base, 'kl', '', 'kl_3'), base)
})
