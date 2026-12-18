// Test logic tab Issues (src/lib/issues.js)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  normIssues, isCaseOverdue, countCases, customerNames, casesOf, casePatchFromDraft, leadInfo, donePatch,
  mergeIssuesOnlineFirst, issuesFromFile, exportSheets, fmtDay, daysBetween, actImages, caseLink,
} from '../src/lib/issues.js'
import makeDemo from '../src/data/demo/issues.js'

const NOW = Date.parse('2026-12-18T12:00:00')
const sample = () => ({
  customers: {
    'B Cty': { cases: { c1: { title: 'Cũ', status: 'Pending', created_at: '2026-12-01' }, c2: { title: 'Mới', status: 'Pending', created_at: '2026-12-17' } } },
    'A Cty': { cases: { c3: { title: 'Xong', status: 'Fixed', created_at: '2026-11-01', folder_path: 'X:/old' } } },
  },
})

test('normIssues điền mặc định, không đổi dữ liệu gốc', () => {
  const raw = { customers: { K: { cases: {} } } }
  const n = normIssues(raw)
  assert.equal(n.version, 2)
  assert.deepEqual(n.settings.case_types, ['Inbound Call', 'Customer Support', 'Other'])
  assert.equal(n.settings.activity_types.length, 6)
  n.customers.K.cases.x = {}
  assert.deepEqual(raw.customers.K.cases, {})
  assert.deepEqual(normIssues(null).customers, {})
})

test('quá hạn = Pending tạo quá 7 ngày; đếm và lọc', () => {
  const d = normIssues(sample())
  assert.equal(isCaseOverdue(d.customers['B Cty'].cases.c1, NOW), true)
  assert.equal(isCaseOverdue(d.customers['B Cty'].cases.c2, NOW), false)
  assert.equal(isCaseOverdue(d.customers['A Cty'].cases.c3, NOW), false)
  assert.deepEqual(countCases(d, NOW), { all: 3, pending: 1, overdue: 1, done: 1 })
  assert.deepEqual(customerNames(d, '', 'all', NOW), ['A Cty', 'B Cty'])
  assert.deepEqual(customerNames(d, '', 'overdue', NOW), ['B Cty'])
  assert.deepEqual(customerNames(d, 'xong', 'all', NOW), ['A Cty']) // tìm trong nội dung case
  assert.deepEqual(casesOf(d.customers['B Cty'], 'all', NOW).map(([id]) => id), ['c2', 'c1'])
  assert.equal(caseLink(d.customers['A Cty'].cases.c3), 'X:/old')
})

test('lưu case: mọi thiết bị Fixed → case Fixed; tiêu đề trống', () => {
  const p = casePatchFromDraft({ title: '  ', status: 'Pending', devices: [{ device: 'MD', status: 'Fixed' }, { status: 'Fixed' }] })
  assert.equal(p.status, 'Fixed')
  assert.equal(p.title, '(Không có tiêu đề)')
  assert.equal(p.devices[1].device, 'N/A')
  assert.ok(p.devices[0].device_id)
  assert.equal(casePatchFromDraft({ status: 'Pending', devices: [] }).status, 'Pending')
})

test('lead-time: còn hạn / đến hạn / quá hạn / xong sớm, muộn', () => {
  assert.equal(leadInfo({ lead_time: '2026-12-20' }, '2026-12-18').state, 'left')
  assert.equal(leadInfo({ lead_time: '2026-12-18' }, '2026-12-18').state, 'today')
  const o = leadInfo({ lead_time: '2026-12-15' }, '2026-12-18')
  assert.equal(o.state, 'overdue')
  assert.equal(o.days, 3)
  assert.equal(o.overdue, true)
  assert.equal(leadInfo({ lead_time: '2026-12-15', task_done: true, done_date: '2026-12-14' }, '2026-12-18').state, 'early')
  assert.equal(leadInfo({ lead_time: '2026-12-15', task_done: true, done_date: '2026-12-10', lead_delta_days: 2 }).state, 'late')
  assert.equal(leadInfo({}).has, false)
  assert.deepEqual(donePatch({ lead_time: '2026-12-15' }, true, '2026-12-18'), { task_done: true, done_date: '2026-12-18', lead_delta_days: 3 })
  assert.deepEqual(donePatch({ lead_time: '2026-12-15' }, false, '2026-12-18'), { task_done: false, done_date: '', lead_delta_days: null })
  assert.equal(daysBetween('15/12/2026', '2026-12-18'), 3)
  assert.equal(fmtDay('2026-1-5'), '05-01-2026')
})

test('ảnh activity: gộp image_url vào images, không trùng', () => {
  assert.deepEqual(actImages({ images: ['a', ''], image_url: 'b' }), ['a', 'b'])
  assert.deepEqual(actImages({ images: ['a'], image_url: 'a' }), ['a'])
})

test('đồng bộ file cũ: giữ dữ liệu online, chỉ thêm mục chưa có', () => {
  const online = {
    settings: { case_types: ['Inbound Call'], activity_types: ['Onsite'] },
    customers: { K: { cases: { c1: { title: 'Online', devices: [{ device_id: 'd1', device: 'A' }], activities: [{ id: 'a1', activity: 'giữ' }] } } } },
  }
  const file = issuesFromFile({
    settings: { case_types: ['Mới'] },
    issues: {
      K: { cases: { c1: { title: 'File', devices: [{ device_id: 'd1', device: 'B' }, { device_id: 'd2' }], activities: [{ id: 'a1', activity: 'đè?' }, { id: 'a2' }] } } },
      M: { folder_path: 'X', cases: { c9: { type: 'Depot', folder_path: 'Y:/p' } } },
    },
  })
  const m = mergeIssuesOnlineFirst(online, file)
  assert.deepEqual(m.settings.case_types, ['Inbound Call', 'Mới'])
  const c1 = m.customers.K.cases.c1
  assert.equal(c1.title, 'Online')
  assert.deepEqual(c1.devices.map((d) => d.device_id), ['d1', 'd2'])
  assert.equal(c1.devices[0].device, 'A')
  assert.deepEqual(c1.activities.map((a) => a.activity || a.id), ['giữ', 'a2'])
  const c9 = m.customers.M.cases.c9
  assert.equal(m.customers.M.folder_path, undefined)
  assert.equal(c9.case_type, 'Depot')
  assert.equal(c9.case_link, 'Y:/p')
  assert.equal(c9.status, 'Pending')
  assert.equal(online.customers.K.cases.c1.devices.length, 1) // không sửa dữ liệu gốc
})

test('xuất Excel: đủ dòng Cases / Activities, cột giống bản cũ', () => {
  const d = normIssues(makeDemo().issues)
  const { cases, acts } = exportSheets(d)
  assert.equal(cases[0].length, 8)
  assert.equal(acts[0].length, 12)
  assert.equal(cases.length, 1 + 3)
  assert.equal(acts.length, 1 + 6)
  assert.ok(cases.some((r) => r[5] === 'Yes')) // có case quá hạn trong dữ liệu mẫu
})
