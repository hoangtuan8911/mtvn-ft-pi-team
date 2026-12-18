// Logic thuần của tab PDCA (không JSX). Mọi hàm trả về bản sao mới, không sửa dữ liệu đầu vào.
// Cấu trúc một dự án (giống bản cũ, mục `projects` trên Firebase):
// { id, title, member ('' = cả team), focus, currentPhase: 'Plan'|'Do'|'Check'|'Action', cycleNumber, completed,
//   createdAt: 'yyyy-mm-dd', cycles: [ảnh chụp vòng cũ], phases: { Plan|Do|Check|Action: { tasks, note, completedAt } } }
// Việc trong từng giai đoạn:
//   Plan / Action: { id, text }
//   Do:    { id, text, content, startDate, endDate, leadTime }
//   Check: { id, text, score (0–10 | null), result ('pass'|'fail'|null), note }
// Dự án gắn skill (mới, không bắt buộc): sbu, level, skills: [khóa skill "SBU||Level||Category||Item"].
//   Mỗi việc Plan / Do / Check của skill mang thêm skillKey. Xong Check thì điểm các skill này được ghi
//   vào một đợt chấm mới (xem pdcaScoreSession trong src/lib/assess.js); Check lưu id đợt đó ở scoreSessionId.
//   Dự án cũ không có các trường này thì chạy như trước.

export const PHASES = ['Plan', 'Do', 'Check', 'Action']
export const PHASE_COLOR = { Plan: '#3b82f6', Do: '#f59e0b', Check: '#8b5cf6', Action: '#10b981' }
export const PHASE_BG = { Plan: '#eff6ff', Do: '#fffbeb', Check: '#f5f3ff', Action: '#f0fdf4' }
export const PHASE_DESC = {
  Plan: 'Liệt kê các kế hoạch sẽ thực hiện',
  Do: 'Nội dung, thời gian dự kiến & lead-time cho từng kế hoạch',
  Check: 'Chấm điểm và kết quả Đạt / Chưa đạt',
  Action: 'Liệt kê action tiếp theo — cơ sở cho vòng PDCA mới',
}
// Gợi ý ở chân dự án theo giai đoạn đang chạy
export const PHASE_HINT = {
  Plan: 'Plan chỉ liệt kê kế hoạch — không cần tick hoàn thành',
  Do: 'Điền nội dung & thời gian rồi chuyển Check',
  Check: 'Chấm điểm + Đạt/Chưa đạt rồi chuyển Action',
  Action: 'Liệt kê action cho vòng PDCA tiếp theo',
}

const todayStr = () => new Date().toISOString().slice(0, 10)
const uid = (p) => `${p}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`

export function emptyPhases() {
  const o = {}
  PHASES.forEach((ph) => (o[ph] = { tasks: [], note: '', completedAt: null }))
  return o
}

export function newProject(members = [], date = todayStr()) {
  return {
    id: uid('proj'),
    title: '',
    member: members[0] || '',
    focus: '',
    currentPhase: 'Plan',
    cycleNumber: 1,
    completed: false,
    cycles: [],
    createdAt: date,
    phases: emptyPhases(),
    sbu: '',
    level: '',
    skills: [],
  }
}

/** Việc Plan cho từng skill: tên việc = tên skill, giữ khóa skill. flat: danh sách từ flattenSkills. */
export function skillPlanTasks(keys, flat) {
  return keys.map((key) => {
    const s = flat.find((x) => x.key === key)
    return { id: uid('t'), text: s ? s.item : key.split('||').pop(), skillKey: key }
  })
}

/** Điểm Check của các skill: { khóa skill: điểm } (bỏ qua ô trống). */
export function checkSkillScores(p) {
  const out = {}
  p.phases.Check.tasks.forEach((t) => {
    if (t.skillKey && t.score != null && t.score !== '' && !isNaN(Number(t.score))) out[t.skillKey] = Number(t.score)
  })
  return out
}

/** Bổ sung trường thiếu khi đọc dữ liệu (dữ liệu cũ có thể thiếu phase/tasks). */
export function normProject(p) {
  const src = p && typeof p === 'object' ? p : {}
  const phases = {}
  PHASES.forEach((ph) => {
    const x = (src.phases && src.phases[ph]) || {}
    const tasks = Array.isArray(x.tasks) ? x.tasks : x.tasks && typeof x.tasks === 'object' ? Object.values(x.tasks) : []
    phases[ph] = { ...x, tasks, note: x.note || '', completedAt: x.completedAt || null }
  })
  return {
    ...src,
    title: src.title || '',
    member: src.member || '',
    focus: src.focus || '',
    currentPhase: PHASES.includes(src.currentPhase) ? src.currentPhase : 'Plan',
    cycleNumber: src.cycleNumber || 1,
    completed: !!src.completed,
    cycles: Array.isArray(src.cycles) ? src.cycles : [],
    skills: Array.isArray(src.skills) ? src.skills : [],
    phases,
  }
}

/** Thay một dự án trong danh sách bằng fn(dự án). */
export const updateProject = (list, id, fn) => list.map((p) => (p.id === id ? fn(p) : p))

const withPhase = (p, ph, fn) => ({ ...p, phases: { ...p.phases, [ph]: fn(p.phases[ph]) } })

export const addTask = (p, ph, text, extra = {}) =>
  withPhase(p, ph, (x) => ({ ...x, tasks: [...x.tasks, { id: uid('t'), text, ...extra }] }))

export const delTask = (p, ph, taskId) => withPhase(p, ph, (x) => ({ ...x, tasks: x.tasks.filter((t) => t.id !== taskId) }))

export const updTask = (p, ph, taskId, field, value) =>
  withPhase(p, ph, (x) => ({ ...x, tasks: x.tasks.map((t) => (t.id === taskId ? { ...t, [field]: value } : t)) }))

export const setNote = (p, ph, note) => withPhase(p, ph, (x) => ({ ...x, note }))

const sk = (t) => (t.skillKey ? { skillKey: t.skillKey } : {})

/** Khi sang giai đoạn mới: Do lấy danh sách từ Plan, Check lấy từ Do (chỉ khi giai đoạn đó còn trống). */
export function seedPhase(p, next) {
  const cur = p.phases[next]
  if (cur.tasks.length) return cur
  const stamp = Date.now()
  if (next === 'Do')
    return {
      ...cur,
      tasks: p.phases.Plan.tasks.map((t) => ({ id: `t_${stamp}_${t.id}`, text: t.text, ...sk(t), content: '', startDate: '', endDate: '', leadTime: '' })),
    }
  if (next === 'Check')
    return { ...cur, tasks: p.phases.Do.tasks.map((t) => ({ id: `t_${stamp}_${t.id}`, text: t.text, ...sk(t), score: null, result: null, note: '' })) }
  return cur
}

/** Câu hỏi xác nhận trước khi chuyển giai đoạn (null = không cần hỏi). Trả về { key, n } để dịch. */
export function advanceWarning(p) {
  const items = p.phases[p.currentPhase].tasks
  if (p.currentPhase === 'Plan' && !items.length) return { key: 'Chưa có kế hoạch nào. Vẫn chuyển sang Do?' }
  if (p.currentPhase === 'Do') {
    const n = items.filter((t) => !String(t.content || '').trim() && !(t.startDate || t.endDate || t.leadTime)).length
    if (n) return { key: '{n} kế hoạch chưa điền nội dung/thời gian. Vẫn chuyển sang Check?', n }
  }
  if (p.currentPhase === 'Check') {
    const n = items.filter((t) => !t.result).length
    if (n) return { key: '{n} mục chưa có kết quả Đạt/Chưa đạt. Vẫn chuyển sang Action?', n }
  }
  return null
}

/** Chuyển sang giai đoạn kế tiếp (Action là cuối: dùng completeCycle). */
export function advance(p, date = todayStr()) {
  const i = PHASES.indexOf(p.currentPhase)
  if (i >= PHASES.length - 1) return p
  const next = PHASES[i + 1]
  return {
    ...p,
    currentPhase: next,
    phases: { ...p.phases, [p.currentPhase]: { ...p.phases[p.currentPhase], completedAt: date }, [next]: seedPhase(p, next) },
  }
}

export const completeWarning = (p) => (p.phases.Action.tasks.length ? null : { key: 'Chưa có action tiếp theo. Vẫn hoàn thành vòng này?' })

export const completeCycle = (p, date = todayStr()) => ({
  ...withPhase(p, 'Action', (x) => ({ ...x, completedAt: date })),
  completed: true,
})

/** Vòng mới của dự án gắn skill: Plan có sẵn lại các skill của dự án. */
function reseedPlan(p) {
  const ph = emptyPhases()
  const seen = {}
  p.phases.Plan.tasks.forEach((t) => t.skillKey && (seen[t.skillKey] = t.text))
  ph.Plan.tasks = (p.skills || []).map((key) => ({ id: uid('t'), text: seen[key] || key.split('||').pop(), skillKey: key }))
  return ph
}

/** Lưu vòng hiện tại vào lịch sử và mở vòng mới từ Plan. */
export function startNewCycle(p, date = todayStr()) {
  const snap = {
    cycleNumber: p.cycleNumber || 1,
    completedAt: date,
    createdAt: p.createdAt || null,
    focus: p.focus || '',
    phases: JSON.parse(JSON.stringify(p.phases)),
  }
  return {
    ...p,
    completed: false,
    currentPhase: 'Plan',
    cycleNumber: (p.cycleNumber || 1) + 1,
    createdAt: date,
    phases: reseedPlan(p),
    cycles: [...(p.cycles || []), snap],
  }
}

/** Số liệu một vòng: số mục từng giai đoạn, số Đạt/Chưa đạt, điểm TB phần Check. */
export function cycleStats(phases = {}) {
  const len = (ph) => ((phases[ph] && phases[ph].tasks) || []).length
  const chk = (phases.Check && phases.Check.tasks) || []
  const scores = chk.map((t) => t.score).filter((s) => s != null && s !== '' && !isNaN(s)).map(Number)
  return {
    plan: len('Plan'),
    doo: len('Do'),
    chk: chk.length,
    act: len('Action'),
    pass: chk.filter((t) => t.result === 'pass').length,
    fail: chk.filter((t) => t.result === 'fail').length,
    avg: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null,
  }
}

/** Các vòng cũ + vòng hiện tại (cho bảng Report). */
export function allCycleSnaps(p) {
  return [
    ...(p.cycles || []),
    {
      cycleNumber: p.cycleNumber || 1,
      completedAt: p.completed ? p.phases.Action.completedAt : null,
      createdAt: p.createdAt,
      focus: p.focus || '',
      phases: p.phases,
      isCurrent: true,
      isCompleted: !!p.completed,
    },
  ]
}

/** Việc Do quá hạn: dự án đang ở Do, có ngày kết thúc đã qua. */
export const isOverdue = (p, task, today = todayStr()) =>
  !p.completed && p.currentPhase === 'Do' && !!task.endDate && task.endDate < today

export const overdueCount = (p, today = todayStr()) => p.phases.Do.tasks.filter((t) => isOverdue(p, t, today)).length
