// Test logic tab Chấm điểm: tạo đợt (sao chép điểm), lưu & khóa, xóa, nhập / xuất Excel.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createSession, saveMember, saveAll, deleteSession, setDraftScore, memLocked, sessLocked,
  headerLayout, parseScoreSheet, importForSession, importAll, buildExport, pickExportSessions, mergeSkills, attKey,
} from '../src/lib/assess.js'

const ATT = [{ id: 'speed', group: 'cm', label: 'Job Speed', desc: '' }]
const K = 'Metal Detector||Basic||Installation||Đấu điện'
const base = () => ({
  sessions: [
    { id: 's1', date: '2026-01-01', cycle: 'Plan', label: 'A', members: ['Nick Lai', 'Ace Nguyen'] },
    { id: 's2', date: '2026-06-01', cycle: 'Do', label: 'B', members: ['Nick Lai', 'Ace Nguyen'] },
  ],
  scores: { s1: { 'Nick Lai': { [K]: 3 } }, s2: { 'Nick Lai': { [K]: 6 }, 'Ace Nguyen': { [K]: 4 } } },
})

test('tạo đợt mới: không có chu kỳ PDCA, điền sẵn điểm hiện tại (đợt mới nhất có điểm)', () => {
  const { sessions, scores } = base()
  const r = createSession({ sessions, scores, form: { date: '2026-12-01', label: '' }, members: ['Nick Lai', 'Ace Nguyen', 'Ben Pham'], picked: ['Nick Lai'], id: 'new' })
  assert.equal(r.sessions.length, 3)
  assert.deepEqual(r.sess, { id: 'new', date: '2026-12-01', label: 'Đợt chấm 2026-12-01', members: ['Nick Lai'] })
  assert.deepEqual(r.scores.new, scores.s2)
  r.scores.new['Nick Lai'][K] = 9
  assert.equal(scores.s2['Nick Lai'][K], 6, 'bản sao độc lập, đợt cũ không đổi')
})

test('điền sẵn theo đợt mới nhất theo ngày, bỏ qua đợt trống', () => {
  const { sessions, scores } = base()
  // đợt trống nằm cuối danh sách, đợt s2 nằm trước s1 trong mảng
  const list = [sessions[1], sessions[0], { id: 's3', date: '2026-07-01', label: 'trống', members: ['Nick Lai'] }]
  const r = createSession({ sessions: list, scores: { ...scores, s3: {} }, form: { date: '2026-12-01', label: 'X' }, members: ['Nick Lai'], picked: [], id: 'n' })
  assert.deepEqual(r.scores.n, scores.s2)
})

test('tạo đợt không chọn ai = cả đội; có file thì lấy điểm và người trong file', () => {
  const { sessions, scores } = base()
  const all = createSession({ sessions, scores, form: { date: 'd', label: 'X' }, members: ['A', 'B'], picked: [], id: 'n1' })
  assert.deepEqual(all.sess.members, ['A', 'B'])
  const imported = { members: ['Ben Pham'], skills: {}, cat2: {}, scores: { 'Ben Pham': { [K]: 7 } } }
  const f = createSession({ sessions, scores, form: { date: 'd', label: 'X' }, members: ['A'], picked: ['A'], imported, id: 'n2' })
  assert.deepEqual(f.sess.members, ['Ben Pham'])
  assert.deepEqual(f.scores.n2, { 'Ben Pham': { [K]: 7 } })
})

test('lưu & khóa một người, rồi cả đợt; xóa đợt', () => {
  const { sessions, scores } = base()
  let draft = setDraftScore({}, 'Ace Nguyen', K, 8)
  draft = setDraftScore(draft, 'Ace Nguyen', 'attitude||speed', 5)
  const r1 = saveMember({ sessions, scores, sessId: 's2', member: 'Ace Nguyen', draft: draft['Ace Nguyen'] })
  assert.deepEqual(r1.scores.s2['Ace Nguyen'], { [K]: 8, 'attitude||speed': 5 })
  assert.equal(r1.scores.s2['Nick Lai'][K], 6)
  const s2 = r1.sessions.find((s) => s.id === 's2')
  assert.ok(memLocked(s2, 'Ace Nguyen') && !memLocked(s2, 'Nick Lai') && !sessLocked(s2))

  const cleared = setDraftScore(draft, 'Ace Nguyen', K, null)
  assert.equal(K in cleared['Ace Nguyen'], false)

  const r2 = saveAll({ sessions: r1.sessions, scores: r1.scores, sessId: 's2', members: ['Nick Lai', 'Ace Nguyen'], draft: { 'Nick Lai': { [K]: 10 } } })
  const s2b = r2.sessions.find((s) => s.id === 's2')
  assert.ok(sessLocked(s2b) && memLocked(s2b, 'Nick Lai'))
  assert.equal(r2.scores.s2['Nick Lai'][K], 10)
  assert.equal(r2.scores.s2['Ace Nguyen'][K], 8)

  const r3 = deleteSession({ ...r2, id: 's1' })
  assert.deepEqual(r3.sessions.map((s) => s.id), ['s2'])
  assert.equal('s1' in r3.scores, false)
})

test('đọc tiêu đề có / không có cột 2nd Category', () => {
  assert.equal(headerLayout(['SBU', 'Level', 'Category', 'Skill', 'Nick Lai']).memStart, 4)
  const h = headerLayout(['SBU', 'Level', 'Category', '2nd Category', 'Skill', 'Nick Lai'])
  assert.equal(h.iCat2, 3)
  assert.equal(h.iSkill, 4)
  assert.equal(h.memStart, 5)
})

test('nhập sheet điểm → điểm; dòng Attitude theo nhãn → khóa theo id', () => {
  const rows = [
    ['SBU', 'Level', 'Category', '2nd Category', 'Skill', 'Nick Lai', 'Ace Nguyen'],
    ['Metal Detector', 'Basic', 'Installation', 'Điện', 'Đấu điện', '7', '6,5'],
    ['Metal Detector', 'Basic', 'Installation', '', 'Lắp băng tải', '', '3'],
    ['Attitude', '—', 'Behaviour', '', 'Job Speed', '8', ''],
  ]
  const p = parseScoreSheet(rows, ATT)
  assert.deepEqual(p.members, ['Nick Lai', 'Ace Nguyen'])
  assert.deepEqual(p.scores['Nick Lai'], { [K]: 7, 'attitude||speed': 8 })
  assert.equal(p.scores['Ace Nguyen'][K], 6.5)
  assert.deepEqual(p.skills['Metal Detector'].Basic.Installation, ['Đấu điện', 'Lắp băng tải'])
  assert.equal(p.cat2[K], 'Điện')
  assert.equal(attKey('Không có', ATT), 'attitude||Không có')
})

test('bỏ qua sheet job nhập nhầm và sheet không có số', () => {
  assert.equal(parseScoreSheet([['SO Number', 'Account Name', 'x', 'y', 'Technician'], ['1', '2', '3', '4', '5']]), null)
  assert.equal(parseScoreSheet([['SBU', 'Level', 'Category', 'Skill', 'Nick Lai'], ['MD', 'Basic', 'C', 'S', '']]), null)
})

test('gắn file khi tạo đợt: gộp mọi sheet điểm vào một đợt', () => {
  const sheets = [
    { name: 'S1', rows: [['SBU', 'Level', 'Category', 'Skill', 'Nick Lai'], ['Metal Detector', 'Basic', 'Installation', 'Đấu điện', 5]] },
    { name: 'S2', rows: [['SBU', 'Level', 'Category', 'Skill', 'Ben Pham'], ['X-ray', 'Basic', 'Cal', 'Hiệu chuẩn', 4]] },
    { name: 'Sessions', rows: [['ID'], ['x']] },
  ]
  const r = importForSession(sheets, ATT)
  assert.deepEqual(r.members, ['Nick Lai', 'Ben Pham'])
  assert.equal(r.scores['Ben Pham']['X-ray||Basic||Cal||Hiệu chuẩn'], 4)
  assert.deepEqual(Object.keys(r.skills), ['Metal Detector', 'X-ray'])
  assert.equal(importForSession([{ name: 'x', rows: [] }]), null)
})

test('gộp cây skill không xóa skill cũ', () => {
  const m = mergeSkills({ MD: { Basic: { A: ['a1'] } } }, { MD: { Basic: { A: ['a1', 'a2'], B: ['b1'] } } })
  assert.deepEqual(m, { MD: { Basic: { A: ['a1', 'a2'], B: ['b1'] } } })
})

test('xuất rồi nhập lại toàn bộ → giữ nguyên điểm, ô trống không thành 0', () => {
  const { sessions, scores } = base()
  scores.s2['Nick Lai']['attitude||speed'] = 9
  const flat = [{ sbu: 'Metal Detector', lvl: 'Basic', cat: 'Installation', cat2: '', item: 'Đấu điện', key: K }]
  const sheets = buildExport({ members: ['Nick Lai', 'Ace Nguyen'], flat, attItems: ATT, sessions, scores, actions: [{ id: 'a1', member: '', date: '2026-01-02', text: 'Học', done: true }] })
  assert.deepEqual(sheets.map((s) => s.name), ['2026-01-01 Plan A', '2026-06-01 Do B', 'Action Items', 'Sessions'])
  assert.deepEqual(sheets[0].rows[2], ['Attitude', '—', 'Behaviour', 'Job Speed', '', ''])
  assert.deepEqual(sheets[2].rows[1], ['a1', 'All Team', '2026-01-02', 'Học', '✓'])

  // Nhập vào dữ liệu trống: tạo lại 2 đợt theo sheet Sessions, đúng điểm
  const r = importAll({ sheets, sessions: [], scores: {}, attItems: ATT })
  assert.equal(r.count, 2)
  assert.deepEqual(r.sessions.map((s) => s.id), ['s1', 's2'])
  assert.deepEqual(r.scores.s2['Nick Lai'], { [K]: 6, 'attitude||speed': 9 })
  assert.deepEqual(r.scores.s1['Ace Nguyen'], {})
  assert.equal(r.lastId, 's2')
  assert.deepEqual(r.skills['Metal Detector'].Basic.Installation, ['Đấu điện'])
})

test('nhập sheet lạ → tạo đợt mới theo tên sheet', () => {
  const sheets = [{ name: 'Đợt lạ', rows: [['SBU', 'Level', 'Category', 'Skill', 'Ben Pham'], ['MD', 'Basic', 'C', 'S', 5]] }]
  const r = importAll({ sheets, sessions: [], scores: {}, now: () => 123, todayStr: '2026-12-18' })
  assert.deepEqual(r.sessions[0], { id: 'sess_123_0', date: '2026-12-18', cycle: 'Do', label: 'Đợt lạ', members: ['Ben Pham'] })
  assert.deepEqual(r.newMembers, ['Ben Pham'])
})

test('chọn đợt để xuất: mới nhất / tất cả / một đợt; tên sheet trùng thêm _2', () => {
  const { sessions } = base()
  assert.deepEqual(pickExportSessions(sessions, 'latest').map((s) => s.id), ['s2'])
  assert.deepEqual(pickExportSessions(sessions, 'all').map((s) => s.id), ['s2', 's1'])
  assert.deepEqual(pickExportSessions(sessions, 's1').map((s) => s.id), ['s1'])
  const dup = [sessions[0], { ...sessions[0], id: 's9' }]
  const names = buildExport({ members: [], flat: [], attItems: [], sessions: dup, scores: {} }).map((s) => s.name)
  assert.deepEqual(names.slice(0, 2), ['2026-01-01 Plan A', '2026-01-01 Plan A_2'])
})

test('điểm cũ: đợt có điểm ngay trước, và so điểm có đổi', async () => {
  const { prevSession, scoreChanged } = await import('../src/lib/assess.js')
  const { sessions, scores } = base()
  const list = [...sessions, { id: 'e', date: '2026-07-01' }, { id: 'n', date: '2026-08-01' }]
  assert.equal(prevSession(list, { ...scores, e: {} }, 'n').id, 's2', 'bỏ qua đợt trống')
  assert.equal(prevSession(list, scores, 's1'), null)
  assert.equal(scoreChanged(6, '6'), false)
  assert.equal(scoreChanged(null, ''), false)
  assert.equal(scoreChanged(0, null), true)
  assert.equal(scoreChanged(6, 7), true)
})

test('điểm Check PDCA → đợt mới đã khóa, chỉ đổi skill của người đó, đợt cũ không đổi', async () => {
  const { pdcaScoreSession } = await import('../src/lib/assess.js')
  const { sessions, scores } = base()
  const K2 = 'X-ray||Basic||Installation||IO'
  const r = pdcaScoreSession({ sessions, scores, member: 'Ace Nguyen', changes: { [K]: 9, [K2]: 5 }, label: 'PDCA: A', date: '2026-12-18', id: 'p1' })
  assert.deepEqual(r.sess, { id: 'p1', date: '2026-12-18', label: 'PDCA: A', members: ['Ace Nguyen'], locked: true, lockedMembers: { 'Ace Nguyen': true } })
  assert.deepEqual(r.scores.p1['Ace Nguyen'], { [K]: 9, [K2]: 5 })
  assert.deepEqual(r.scores.p1['Nick Lai'], { [K]: 6 }, 'người khác chép nguyên')
  assert.equal(scores.s2['Ace Nguyen'][K], 4, 'đợt cũ không đổi')
  assert.equal(r.sessions.length, 3)
})

test('chấm nhanh 1 skill: có ghi chú thì lưu kèm đợt, không có thì không thêm trường note', async () => {
  const { pdcaScoreSession } = await import('../src/lib/assess.js')
  const { sessions, scores } = base()
  const r = pdcaScoreSession({ sessions, scores, member: 'Nick Lai', changes: { [K]: 8 }, label: 'Chấm nhanh', date: '2026-12-18', id: 'q1', note: 'xử lý tốt lỗi X-ray' })
  assert.equal(r.sess.note, 'xử lý tốt lỗi X-ray')
  assert.equal(r.scores.q1['Nick Lai'][K], 8)
  const r2 = pdcaScoreSession({ sessions, scores, member: 'Nick Lai', changes: { [K]: 8 }, label: 'Chấm nhanh', date: '2026-12-18', id: 'q2', note: '' })
  assert.equal('note' in r2.sess, false)
})
