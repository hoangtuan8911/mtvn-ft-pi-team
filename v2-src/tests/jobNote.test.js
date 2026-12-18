import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_CFG, loadCfg, storeCfg, setColField, addOption, removeOption, syncSbu, blankNote, filterNotes,
} from '../src/lib/jobNote.js'

const cols = DEFAULT_CFG.columns
const notes = [
  { id: '1', sbu: 'X-ray', jobtype: 'Installation', note: 'Kiểm tra tube', remark: '' },
  { id: '2', sbu: 'Checkweigher', jobtype: 'Troubleshooting', note: 'băng tải', remark: 'gấp' },
  { id: '3', sbu: 'x-ray', jobtype: '', note: '', remark: 'TUBE mới' },
]

test('filterNotes: tìm mọi cột, không phân biệt hoa thường', () => {
  assert.deepEqual(filterNotes(notes, cols, 'tube', cols[0], 'all').map((n) => n.id), ['1', '3'])
  assert.equal(filterNotes(notes, cols, '', cols[0], 'all').length, 3)
})

test('filterNotes: lọc theo cột dropdown', () => {
  assert.deepEqual(filterNotes(notes, cols, '', cols[0], 'X-ray').map((n) => n.id), ['1', '3'])
  assert.deepEqual(filterNotes(notes, cols, 'gấp', cols[0], 'Checkweigher').map((n) => n.id), ['2'])
  assert.equal(filterNotes(notes, cols, '', undefined, 'X-ray').length, 3)
})

test('blankNote: cột date điền hôm nay', () => {
  const n = blankNote([...cols, { id: 'd', type: 'date' }])
  assert.equal(n.sbu, '')
  assert.match(n.d, /^\d{4}-\d{2}-\d{2}$/)
})

test('sửa cấu hình cột', () => {
  let c = setColField(DEFAULT_CFG, 'remark', 'label', 'Ghi chú khác')
  assert.equal(c.columns[3].label, 'Ghi chú khác')
  assert.equal(DEFAULT_CFG.columns[3].label, 'Remark')
  c = addOption(c, 'sbu', '  Vision ')
  assert.ok(c.columns[0].options.includes('Vision'))
  assert.equal(addOption(c, 'sbu', '   '), c)
  c = removeOption(c, 'sbu', 'Vision')
  assert.ok(!c.columns[0].options.includes('Vision'))
  c = syncSbu(c, ['A', 'B'])
  assert.deepEqual(c.columns[0].options, ['A', 'B'])
})

test('loadCfg / storeCfg dùng khóa v2_jn_cfg', () => {
  const store = {}
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v) }
  assert.equal(loadCfg(), DEFAULT_CFG)
  const c = setColField(DEFAULT_CFG, 'note', 'type', 'text')
  storeCfg(c)
  assert.ok('v2_jn_cfg' in store)
  assert.equal(loadCfg().columns[2].type, 'text')
  store.v2_jn_cfg = '{bad'
  assert.equal(loadCfg(), DEFAULT_CFG)
  delete globalThis.localStorage
})
