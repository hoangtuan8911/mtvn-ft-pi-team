// Test logic tab Pending Job: node --test tests/pendingJobs.test.js
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  parseDate, fmtDate, normPending, isDone, isIncomplete, actLead, jobOverdue, scanOverdue, parseNotesBlob,
  parseImport, mergeImport, visibleJobs, emptyFilters, columnValues, findFocusJob, addPoint, readPoints,
  mergePoints, matchMember, extractJobs, lastImportLabel,
} from '../src/lib/pendingJobs.js'
import makeDemo from '../src/data/demo/pendingJobs.js'

test('parseDate nhận nhiều dạng ngày', () => {
  assert.equal(parseDate('05-Dec-2026'), '2026-12-05')
  assert.equal(parseDate('2026-1-7 10:00'), '2026-01-07')
  assert.equal(parseDate('25/12/2026'), '2026-12-25') // ngày > 12 → dd/mm
  assert.equal(parseDate('3/4/2026'), '2026-03-04') // mơ hồ → mm/dd như bản cũ
  assert.equal(parseDate(46000), '2025-12-09') // số serial Excel
  assert.equal(parseDate(''), '')
  assert.equal(fmtDate('2026-12-05'), '05-Dec-2026')
})

test('normPending: dạng mảng cũ, serial chuỗi, giữ lastImport', () => {
  const d = normPending([{ woNumber: ' 123 ', serial: 'A1, A2', actions: [{ date: '01-Jan-2026', lead_time: '2026-01-05', task_done: 1 }] }])
  assert.equal(d.jobs[0].woNumber, '123')
  assert.deepEqual(d.jobs[0].serials, ['A1', 'A2'])
  assert.equal(d.jobs[0].actions[0].leadTime, '2026-01-05')
  assert.equal(d.jobs[0].actions[0].done, true)
  assert.equal(d.lastImport, undefined)
  const e = normPending({ jobs: [], lastImport: { at: 'x', added: '3' } })
  assert.equal(e.lastImport.added, 3)
})

test('isDone / isIncomplete theo WO Status', () => {
  assert.equal(isDone({ woStatus: 'Completed' }), true)
  assert.equal(isDone({ woStatus: 'Job Cancelled' }), true)
  assert.equal(isDone({ woStatus: 'Job Incomplete' }), false)
  assert.equal(isDone({ woStatus: 'In Progress' }), false)
  assert.equal(isDone({ woStatus: '' }), false)
  assert.equal(isIncomplete({ woStatus: 'job in-complete' }), true)
})

test('actLead: quá hạn, còn hạn, xong sớm/muộn', () => {
  const today = '2026-12-18'
  assert.deepEqual(actLead({ leadTime: '2026-12-15' }, today).label, 'Overdue 3 ngày')
  assert.equal(actLead({ leadTime: '2026-12-15' }, today).overdue, true)
  assert.equal(actLead({ leadTime: '2026-12-20' }, today).label, 'Còn 2 ngày')
  assert.equal(actLead({ leadTime: '2026-12-18' }, today).label, 'Due hôm nay')
  assert.equal(actLead({ leadTime: '2026-12-15', done: true, doneDate: '2026-12-14' }, today).label, 'Sớm 1 ngày')
  assert.equal(actLead({ leadTime: '2026-12-15', done: true, doneDate: '2026-12-17' }, today).overdue, false)
  assert.equal(actLead({}, today).has, false)
  assert.equal(jobOverdue({ actions: [{ leadTime: '2026-12-01' }] }, today), true)
})

test('scanOverdue: báo mỗi action quá hạn 1 lần / người / ngày, chỉ người xem được', () => {
  const jobs = [{ id: 'j1', woNumber: '400', actions: [{ id: 'a1', leadTime: '2026-12-10', content: 'Chờ hàng' }, { id: 'a2', leadTime: '2026-12-30' }] }]
  const users = [{ login: 'Nick' }, { login: 'ben' }, { login: '' }]
  const canAccess = (u) => u.login !== 'ben'
  const items = scanOverdue(jobs, [], users, canAccess, '2026-12-18')
  assert.equal(items.length, 1)
  assert.equal(items[0].to, 'nick')
  assert.equal(items[0].from, 'system')
  assert.equal(items[0].tab, 'pendingjobs')
  assert.equal(items[0].jobId, 'j1')
  assert.equal(items[0].odKey, 'od:a1:2026-12-10:2026-12-18')
  assert.match(items[0].body, /WO 400 · Chờ hàng · Overdue 8 ngày/)
  assert.equal(scanOverdue(jobs, items, users, canAccess, '2026-12-18'), null) // không gửi trùng
  assert.equal(scanOverdue(jobs, items, users, canAccess, '2026-12-19').length, 2) // ngày mới báo lại
})

test('parseNotesBlob tách nhiều ghi chú trong một ô', () => {
  const a = parseNotesBlob('Ghi chú đầu 05-Dec-2026 Nick Lai: chờ hàng - 07Dec2026 Ben: đã nhận')
  assert.equal(a.length, 3)
  assert.equal(a[0].content, 'Ghi chú đầu')
  assert.deepEqual([a[1].date, a[1].person, a[1].content], ['2026-12-05', 'Nick Lai', 'chờ hàng'])
  assert.deepEqual([a[2].date, a[2].person, a[2].content], ['2026-12-07', 'Ben', 'đã nhận'])
})

test('matchMember khớp tên đầy đủ / một phần', () => {
  const m = ['Nick Lai', 'Ace Nguyen']
  assert.equal(matchMember('nick lai', m), 'Nick Lai')
  assert.equal(matchMember('Ace', m), 'Ace Nguyen')
  assert.equal(matchMember('Someone', m), 'Someone')
})

const REPORT = [
  ['SAP ID', 'Work Order Status', 'Sub Work Type', 'Account Name', 'Service Territory', 'City', 'Technician First Name', 'Technician Last Name', 'Actual Start', 'Internal Note'],
  ['400', 'Job Incomplete', 'Repair', 'Cty A &amp; B', 'VN-HCM-PI', 'HCM', 'Nick', 'Lai', '05-Dec-2026', '05-Dec-2026 Nick Lai: chờ hàng'],
  ['400', 'Job Incomplete', 'Repair', 'Cty A &amp; B', 'VN-HCM-PI', 'HCM', 'Ace', 'Nguyen', '05-Dec-2026', '05-Dec-2026 Nick Lai: chờ hàng'],
  ['401', 'Completed', 'PM', 'Cty C', 'VN-HN-PI', 'HN', 'Ben', 'Pham', '2026-12-01', ''],
  ['402', 'Job Incomplete', 'PM', 'Cty D', 'SG-XX', 'X', 'Ben', 'Pham', '', ''],
]

test('parseImport: report CRM, bỏ territory ngoài HCM/HN, gộp dòng trùng WO', () => {
  const r = parseImport(REPORT, ['Nick Lai', 'Ace Nguyen', 'Ben Pham'])
  assert.equal(r.isReport, true)
  assert.equal(r.skipped, 1)
  assert.equal(r.hasHcmPi, true)
  assert.equal(r.jobs.length, 2)
  const j = r.jobs[0]
  assert.equal(j.shipTo, 'Cty A & B')
  assert.equal(j.ftHost, 'Nick Lai')
  assert.equal(j.ftSupport, 'Ace Nguyen')
  assert.equal(j.woType, 'Repair')
  assert.equal(j.actions.length, 1) // ghi chú trùng bị bỏ
  assert.equal(parseImport([['foo'], ['x']], []).error.startsWith('Không nhận ra header'), true)
  assert.equal(parseImport([['WO']], []).error, 'File Excel trống')
})

test('mergeImport: gộp, giữ Ship to và action trên web, đếm Incomplete→Completed, không xóa WO', () => {
  const online = {
    jobs: [
      { id: 'w1', woNumber: '400', shipTo: 'Tên sửa trên web', woStatus: 'Job Incomplete', actions: [{ id: 'x', date: '2026-12-10', person: 'Ben', content: 'gọi khách' }] },
      { id: 'w2', woNumber: '401', woStatus: 'Job Incomplete', actions: [] },
      { id: 'w3', woNumber: '999', woStatus: 'Job Incomplete', actions: [] },
    ],
    lastImport: { at: 'old' },
  }
  const inc = parseImport(REPORT, ['Nick Lai', 'Ace Nguyen', 'Ben Pham']).jobs
  const { jobs, stats } = mergeImport(online, inc)
  assert.equal(jobs.length, 3)
  const j400 = jobs.find((j) => j.woNumber === '400')
  assert.equal(j400.id, 'w1')
  assert.equal(j400.shipTo, 'Tên sửa trên web')
  assert.equal(j400.ftHost, 'Nick Lai')
  assert.deepEqual(j400.actions.map((a) => a.date), ['2026-12-10', '2026-12-05']) // mới nhất trước
  assert.equal(jobs.find((j) => j.woNumber === '401').woStatus, 'Completed')
  assert.deepEqual(stats, { matchedJobs: 2, addedJobs: 0, addedActs: 1, dupActs: 0, completed: 1 })
  assert.equal(online.jobs[0].actions.length, 1) // không sửa dữ liệu gốc
  // Nhập lại lần 2: không thêm action trùng
  const again = mergeImport({ jobs }, inc)
  assert.equal(again.stats.addedActs, 0)
  assert.equal(again.stats.dupActs, 1)
  assert.match(lastImportLabel({ at: '2026-12-18T03:00:00Z', added: 1, completed: 2 }), /^Import 18-12-2026 10:00:00 · \+1 line mới · 2 Incomplete→Completed$/)
})

test('visibleJobs: lọc cột, tìm, sắp chưa xong trước; columnValues kiểu Excel', () => {
  const jobs = normPending(makeDemo().pending_jobs).jobs
  const f = { ...emptyFilters(), territory: ['VN-HCM-PI'] }
  const v = visibleJobs(jobs, f, '')
  assert.equal(v.length, 3)
  assert.equal(isDone(v[v.length - 1]), true)
  assert.equal(visibleJobs(jobs, emptyFilters(), 'sông xanh').length, 1)
  assert.deepEqual(columnValues(jobs, f, 'woStatus'), ['Completed', 'Job Incomplete'])
  assert.ok(columnValues(jobs, f, 'territory').includes('VN-HN-PI')) // cột đang lọc vẫn thấy mọi giá trị
})

test('findFocusJob khớp id hoặc số WO', () => {
  const jobs = [{ id: 'pj_1', woNumber: '40012345' }, { id: 'pj_2', woNumber: '40012388' }]
  assert.equal(findFocusJob(jobs, { jobId: 'pj_2' }).id, 'pj_2')
  assert.equal(findFocusJob(jobs, { jobId: 'xx', wo: 'WO 40012345' }).id, 'pj_1')
  assert.equal(findFocusJob(jobs, { jobId: 'pj_1#a1' }).id, 'pj_1')
  assert.equal(findFocusJob(jobs, { jobId: 'nope' }), null)
  assert.equal(findFocusJob(jobs, null), null)
})

test('điểm khôi phục: thêm, bỏ trùng, tối đa 10, đọc dạng cũ', () => {
  const jobs = normPending(makeDemo().pending_jobs).jobs
  let pts = addPoint([], jobs, 'before-import')
  assert.equal(pts.length, 1)
  assert.equal(pts[0].n, jobs.length)
  assert.equal(addPoint(pts, jobs, 'edit'), null) // giống hệt điểm mới nhất
  assert.equal(addPoint(pts, [], 'edit'), null)
  for (let i = 0; i < 12; i++) pts = addPoint(pts, jobs.slice(0, 1 + (i % 4)).concat({ ...jobs[0], id: 'x' + i }), 'edit')
  assert.equal(pts.length, 10)
  // đọc từ cloud: {points} hoặc mảng; job dạng {_json}
  const raw = { points: [{ id: 'p1', at: '2026-12-01', reason: 'edit', jobs: [{ woNumber: '1' }] }, { id: 'bad' }] }
  assert.equal(readPoints(raw).length, 1)
  assert.equal(extractJobs({ _json: JSON.stringify({ jobs: [{ woNumber: '2' }] }) })[0].woNumber, '2')
  const merged = mergePoints(readPoints(raw), [{ id: 'p2', at: '2026-12-02', n: 5, jobs: [] }])
  assert.equal(merged[0].id, 'p2') // nhiều WO trước
})

test('dữ liệu mẫu có đủ trạng thái', () => {
  const jobs = normPending(makeDemo().pending_jobs).jobs
  assert.ok(jobs.some((j) => jobOverdue(j)))
  assert.ok(jobs.some((j) => isDone(j)))
  assert.ok(jobs.some((j) => j.actions.some((a) => { const l = actLead(a); return l.has && !l.done && l.delta < 0 })))
  assert.ok(jobs.some((j) => j.ftSupport.includes(',')))
})
