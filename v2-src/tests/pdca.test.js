// Test logic tab PDCA (src/lib/pdca.js). Chạy: node --test tests/pdca.test.js
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  newProject, normProject, addTask, delTask, updTask, setNote, advance, advanceWarning, completeCycle, completeWarning,
  startNewCycle, cycleStats, allCycleSnaps, isOverdue, overdueCount, updateProject,
} from '../src/lib/pdca.js'
import makeDemo from '../src/data/demo/pdca.js'

test('dự án mới đúng cấu trúc bản cũ', () => {
  const p = newProject(['Nick Lai', 'Ace Nguyen'], '2026-12-01')
  assert.equal(p.member, 'Nick Lai')
  assert.equal(p.currentPhase, 'Plan')
  assert.equal(p.cycleNumber, 1)
  assert.equal(p.completed, false)
  assert.deepEqual(p.cycles, [])
  assert.deepEqual(Object.keys(p.phases), ['Plan', 'Do', 'Check', 'Action'])
  assert.deepEqual(p.phases.Do, { tasks: [], note: '', completedAt: null })
  assert.equal(newProject([]).member, '')
})

test('normProject bù trường thiếu, giữ trường lạ', () => {
  const p = normProject({ id: 'x', title: 'A', extra: 1, phases: { Plan: { tasks: { a: { id: 'a', text: 'k' } } } } })
  assert.equal(p.extra, 1)
  assert.equal(p.currentPhase, 'Plan')
  assert.deepEqual(p.phases.Plan.tasks, [{ id: 'a', text: 'k' }])
  assert.deepEqual(p.phases.Check.tasks, [])
})

test('thêm / sửa / xóa việc và ghi chú không đụng bản gốc', () => {
  const p0 = newProject(['A'])
  const p1 = addTask(p0, 'Plan', 'Học manual')
  assert.equal(p0.phases.Plan.tasks.length, 0)
  assert.equal(p1.phases.Plan.tasks[0].text, 'Học manual')
  const id = p1.phases.Plan.tasks[0].id
  assert.equal(updTask(p1, 'Plan', id, 'text', 'B').phases.Plan.tasks[0].text, 'B')
  assert.equal(delTask(p1, 'Plan', id).phases.Plan.tasks.length, 0)
  assert.equal(setNote(p1, 'Plan', 'n').phases.Plan.note, 'n')
})

test('chuyển giai đoạn: Do lấy từ Plan, Check lấy từ Do, ghi ngày xong', () => {
  let p = addTask(addTask(newProject(['A']), 'Plan', 'K1'), 'Plan', 'K2')
  assert.equal(advanceWarning(p), null)
  p = advance(p, '2026-12-02')
  assert.equal(p.currentPhase, 'Do')
  assert.equal(p.phases.Plan.completedAt, '2026-12-02')
  assert.deepEqual(p.phases.Do.tasks.map((t) => t.text), ['K1', 'K2'])
  assert.deepEqual(Object.keys(p.phases.Do.tasks[0]).sort(), ['content', 'endDate', 'id', 'leadTime', 'startDate', 'text'])
  // Do chưa điền → cảnh báo 2 mục
  assert.equal(advanceWarning(p).n, 2)
  p = updTask(p, 'Do', p.phases.Do.tasks[0].id, 'content', 'abc')
  assert.equal(advanceWarning(p).n, 1)
  p = advance(p, '2026-12-03')
  assert.equal(p.currentPhase, 'Check')
  assert.deepEqual(p.phases.Check.tasks[0], { id: p.phases.Check.tasks[0].id, text: 'K1', score: null, result: null, note: '' })
  assert.equal(advanceWarning(p).n, 2)
  p = advance(p)
  assert.equal(p.currentPhase, 'Action')
  assert.equal(advance(p), p) // Action là cuối
})

test('không ghi đè danh sách đã có khi chuyển lại sang Do', () => {
  let p = addTask(newProject(['A']), 'Plan', 'K1')
  p = { ...p, phases: { ...p.phases, Do: { tasks: [{ id: 'd', text: 'cũ' }], note: '', completedAt: null } } }
  assert.deepEqual(advance(p).phases.Do.tasks, [{ id: 'd', text: 'cũ' }])
})

test('Plan rỗng / Action rỗng thì hỏi xác nhận', () => {
  const p = newProject(['A'])
  assert.ok(advanceWarning(p))
  assert.ok(completeWarning(p))
  assert.equal(completeWarning(addTask(p, 'Action', 'x')), null)
})

test('hoàn thành vòng rồi bắt đầu vòng mới: lưu ảnh chụp vào cycles', () => {
  let p = addTask(newProject(['A'], '2026-11-01'), 'Plan', 'K1')
  p = completeCycle({ ...p, currentPhase: 'Action' }, '2026-12-05')
  assert.equal(p.completed, true)
  assert.equal(p.phases.Action.completedAt, '2026-12-05')
  const n = startNewCycle(p, '2026-12-06')
  assert.equal(n.completed, false)
  assert.equal(n.currentPhase, 'Plan')
  assert.equal(n.cycleNumber, 2)
  assert.equal(n.createdAt, '2026-12-06')
  assert.equal(n.cycles.length, 1)
  assert.deepEqual(n.cycles[0], { cycleNumber: 1, completedAt: '2026-12-06', createdAt: '2026-11-01', focus: '', phases: p.phases })
  assert.notEqual(n.cycles[0].phases, p.phases) // bản sao sâu
  assert.equal(n.phases.Plan.tasks.length, 0)
  const snaps = allCycleSnaps(n)
  assert.equal(snaps.length, 2)
  assert.equal(snaps[1].isCurrent, true)
})

test('cycleStats đếm và tính điểm TB', () => {
  const st = cycleStats({
    Plan: { tasks: [{}, {}] },
    Check: { tasks: [{ score: 8, result: 'pass' }, { score: 4, result: 'fail' }, { score: null, result: null }] },
  })
  assert.deepEqual(st, { plan: 2, doo: 0, chk: 3, act: 0, pass: 1, fail: 1, avg: 6 })
  assert.equal(cycleStats({}).avg, null)
})

test('quá hạn: chỉ tính khi dự án đang ở Do và ngày kết thúc đã qua', () => {
  const p = normProject({ currentPhase: 'Do', phases: { Do: { tasks: [{ endDate: '2026-12-01' }, { endDate: '2026-12-30' }, { endDate: '' }] } } })
  assert.equal(overdueCount(p, '2026-12-18'), 1)
  assert.equal(isOverdue({ ...p, currentPhase: 'Check' }, p.phases.Do.tasks[0], '2026-12-18'), false)
  assert.equal(isOverdue({ ...p, completed: true }, p.phases.Do.tasks[0], '2026-12-18'), false)
})

test('updateProject chỉ thay đúng dự án', () => {
  const list = [{ id: 'a', v: 1 }, { id: 'b', v: 1 }]
  assert.deepEqual(updateProject(list, 'b', (p) => ({ ...p, v: 2 })), [{ id: 'a', v: 1 }, { id: 'b', v: 2 }])
})

test('dữ liệu mẫu có đủ các trạng thái', () => {
  const ps = makeDemo().projects.map(normProject)
  const phases = new Set(ps.filter((p) => !p.completed).map((p) => p.currentPhase))
  assert.deepEqual([...phases].sort(), ['Action', 'Check', 'Do', 'Plan'])
  assert.ok(ps.some((p) => p.completed))
  assert.ok(ps.some((p) => p.cycles.length))
  assert.ok(ps.some((p) => overdueCount(p) > 0))
})

test('dự án gắn skill: Plan theo skill, Do/Check mang skillKey, điểm Check, vòng mới có lại skill', async () => {
  const { skillPlanTasks, checkSkillScores, advance, updTask, startNewCycle, completeCycle } = await import('../src/lib/pdca.js')
  const K1 = 'X-ray||Basic||Installation||Đấu nối IO'
  const K2 = 'X-ray||Basic||Installation||Cài sản phẩm'
  const flat = [{ key: K1, item: 'Đấu nối IO' }, { key: K2, item: 'Cài sản phẩm' }]
  let p = { ...newProject(['David Phu']), sbu: 'X-ray', level: 'Basic', skills: [K1, K2] }
  p = { ...p, phases: { ...p.phases, Plan: { ...p.phases.Plan, tasks: skillPlanTasks(p.skills, flat) } } }
  assert.deepEqual(p.phases.Plan.tasks.map((x) => [x.text, x.skillKey]), [['Đấu nối IO', K1], ['Cài sản phẩm', K2]])
  p = advance(advance(p, 'd1'), 'd2')
  assert.equal(p.currentPhase, 'Check')
  assert.deepEqual(p.phases.Check.tasks.map((x) => x.skillKey), [K1, K2])
  p = updTask(p, 'Check', p.phases.Check.tasks[0].id, 'score', 7)
  assert.deepEqual(checkSkillScores(p), { [K1]: 7 }, 'ô trống không ghi')
  p = startNewCycle(completeCycle(advance(p, 'd3'), 'd4'), 'd5')
  assert.deepEqual(p.phases.Plan.tasks.map((x) => x.skillKey), [K1, K2])
  assert.equal(p.phases.Plan.tasks[0].text, 'Đấu nối IO')
})

test('dự án cũ không có skill vẫn chạy như trước', async () => {
  const { checkSkillScores, startNewCycle } = await import('../src/lib/pdca.js')
  const old = normProject({ id: 'x', title: 'cũ', phases: { Check: { tasks: [{ id: 'c', text: 'a', score: 8 }] } } })
  assert.deepEqual(old.skills, [])
  assert.deepEqual(checkSkillScores(old), {})
  assert.deepEqual(startNewCycle(old, 'd').phases.Plan.tasks, [])
})
