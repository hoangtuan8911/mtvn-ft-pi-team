// Test logic tab Sharepoint Job (src/lib/sharepoint.js)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  parseDate, fmtDate, soKey, normSharepoint, mergeSharepoint, mapColumns, findHeader, rowsToJobs, matchMember,
  visibleJobs, removeAction,
} from '../src/lib/sharepoint.js'
import makeDemo from '../src/data/demo/sharepoint.js'

const MEMBERS = ['Nick Lai', 'Ace Nguyen', 'Ben Pham']

test('đọc ngày nhiều dạng', () => {
  assert.equal(parseDate(46374), '2026-12-18') // số ngày Excel
  assert.equal(parseDate('18-Dec-2026'), '2026-12-18')
  assert.equal(parseDate('2026-12-8 10:00'), '2026-12-08')
  assert.equal(parseDate('12/8/2026'), '2026-12-08') // tháng/ngày
  assert.equal(parseDate('18/12/2026'), '2026-12-18') // ngày > 12 → ngày/tháng
  assert.equal(parseDate('12/18/2026 9:30 AM'), '2026-12-18')
  assert.equal(parseDate(''), '')
  assert.equal(fmtDate('2026-12-08'), '08-Dec-2026')
  assert.equal(soKey(' 45, 46 ,'), '45,46')
})

test('chuẩn hóa: dạng mảng cũ, trạng thái, giữ iqyUrl', () => {
  assert.deepEqual(normSharepoint([{ soNumber: ' 1 ' }]).jobs[0].soNumber, '1')
  const n = normSharepoint({ iqyUrl: 'u', jobs: [{ jobStatus: 'X', actions: [{ content: 'a' }] }] })
  assert.equal(n.iqyUrl, 'u')
  assert.equal(n.jobs[0].jobStatus, 'Pending')
  assert.ok(n.jobs[0].actions[0].id)
  assert.deepEqual(normSharepoint(null), { jobs: [], iqyUrl: '' })
})

test('tìm cột tiêu đề (kể cả mã SharePoint) và đọc dòng', () => {
  const m = mapColumns(['ows_SO_x0020_Number', 'EU Account Name', 'Assigned To', 'Job Description', 'Planned Start Date'])
  assert.deepEqual(m, { soNumber: 0, euAccount: 1, assigned: 2, jobDescription: 3, plannedStart: 4 })
  const rows = [
    ['Báo cáo SharePoint', '', ''],
    ['SO Number', 'EU Account', 'Assigned', 'Job Description', 'Planned Start'],
    ['4500001', 'Cty A', 'nick', 'Lắp máy', 46374],
    ['', '', '', '', ''],
    ['4500002', 'Cty B', 'Người ngoài', 'Bảo trì', '18-Dec-2026'],
  ]
  assert.equal(findHeader(rows).idx, 1)
  const { jobs } = rowsToJobs(rows, MEMBERS)
  assert.equal(jobs.length, 2)
  assert.equal(jobs[0].assigned, 'Nick Lai')
  assert.equal(jobs[0].plannedStart, '2026-12-18')
  assert.equal(jobs[1].assigned, 'Người ngoài')
  assert.equal(rowsToJobs([['a']], MEMBERS).error, 'empty')
  assert.equal(rowsToJobs([['x', 'y'], ['1', '2']], MEMBERS).error, 'nocols')
  assert.equal(matchMember('ben pham', MEMBERS), 'Ben Pham')
})

test('gộp file: Pending / Completed / thêm mới, giữ action', () => {
  const online = {
    iqyUrl: 'u',
    jobs: [
      { id: 'j1', soNumber: '1', jobDescription: 'cũ', jobStatus: 'Completed', actions: [{ id: 'a', content: 'giữ' }] },
      { id: 'j2', soNumber: '2', jobDescription: 'mất khỏi file' },
      { id: 'j3', soNumber: '', jobDescription: 'job tay' },
    ],
  }
  const inc = { jobs: [{ soNumber: ' 1', jobDescription: 'mới', assigned: '' }, { soNumber: '9', jobDescription: 'SO mới' }] }
  const m = mergeSharepoint(online, inc)
  const by = Object.fromEntries(m.jobs.map((j) => [j.soNumber || j.id, j]))
  assert.equal(by['1'].jobStatus, 'Pending')
  assert.equal(by['1'].jobDescription, 'mới')
  assert.equal(by['1'].actions[0].content, 'giữ')
  assert.equal(by['2'].jobStatus, 'Completed')
  assert.equal(by['j3'].jobStatus, 'Pending') // không có SO → không đổi
  assert.equal(by['9'].jobStatus, 'Pending')
  assert.deepEqual(m.stats, { matchedJobs: 1, addedJobs: 1, completedJobs: 1, updatedDesc: 1 })
  assert.equal(m.iqyUrl, 'u')
})

test('lọc + sắp xếp: Pending trước, Start mới trước; lọc cột', () => {
  const { jobs } = normSharepoint(makeDemo().sharepoint_jobs)
  assert.equal(visibleJobs(jobs, { onlyPending: true }).length, 3)
  const all = visibleJobs(jobs, { onlyPending: false })
  assert.equal(all[all.length - 1].jobStatus, 'Completed')
  assert.ok(all[0].plannedStart >= all[1].plannedStart)
  assert.equal(visibleJobs(jobs, { onlyPending: false, colFilter: { assigned: 'ace' } }).length, 1)
  assert.equal(visibleJobs(jobs, { onlyPending: false, q: '4500123403' }).length, 1)
})

test('xóa action → chuyển vào history', () => {
  const job = { actions: [{ id: 'a1', date: '2026-12-01', person: 'P', content: 'x' }, { id: 'a2' }], history: [] }
  const p = removeAction(job, 'a1', 'Admin', '2026-12-18T00:00:00Z')
  assert.deepEqual(p.actions.map((a) => a.id), ['a2'])
  assert.deepEqual(p.history[0], { id: 'a1', date: '2026-12-01', person: 'P', content: 'x', deletedAt: '2026-12-18T00:00:00Z', deletedBy: 'Admin' })
  assert.equal(removeAction(job, 'zz', 'A'), null)
})
