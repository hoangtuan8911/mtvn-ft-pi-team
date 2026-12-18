// Dữ liệu mẫu cho nhóm Đội ngũ + tài khoản. Tên người lấy theo danh sách mặc định của bản cũ.
import { DEFAULT_MEMBERS, DEFAULT_SKILLS, DEFAULT_ATT_ITEMS, flattenSkills } from '../normalize.js'
import { hashPw } from '../../lib/auth.js'

// Số giả ngẫu nhiên cố định để mỗi lần mở đều giống nhau
function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

export function makeTeamDemo() {
  const r = rng(42)
  const flat = flattenSkills(DEFAULT_SKILLS)
  const sessions = [
    { id: 's_demo_1', date: '2026-06-15', cycle: 'Plan', label: 'Đợt 1/2026', members: DEFAULT_MEMBERS },
    { id: 's_demo_2', date: '2026-09-15', cycle: 'Check', label: 'Đợt 2/2026', members: DEFAULT_MEMBERS },
    { id: 's_demo_3', date: '2026-12-10', cycle: 'Action', label: 'Đợt 3/2026', members: DEFAULT_MEMBERS },
  ]
  const scores = {}
  sessions.forEach((s, si) => {
    scores[s.id] = {}
    DEFAULT_MEMBERS.forEach((m, mi) => {
      const o = {}
      flat.forEach((sk) => {
        if (r() < 0.15) return
        const base = 3 + mi * 0.6 + si * 0.8 + (sk.lvl === 'Basic' ? 2 : sk.lvl === 'Expert' ? -2 : 0)
        o[sk.key] = Math.max(1, Math.min(10, Math.round(base + (r() - 0.5) * 4)))
      })
      DEFAULT_ATT_ITEMS.forEach((a) => (o['attitude||' + a.id] = Math.max(2, Math.min(10, Math.round(5 + si + (r() - 0.4) * 5)))))
      scores[s.id][m] = o
    })
  })
  const perm = (show, edit) => ({ show, edit })
  return {
    cfg: {
      members: DEFAULT_MEMBERS,
      skills: DEFAULT_SKILLS,
      skillCat2: {},
      // Mẫu: skill đào tạo / tư vấn gắn nhãn Giao tiếp
      skillComm: Object.fromEntries(flat.filter((s) => /Training|consultation|Đào tạo|Tư vấn/i.test(s.item)).map((s) => [s.key, true])),
      attItems: DEFAULT_ATT_ITEMS,
    },
    sessions,
    scores,
    app_users: {
      rev: 1,
      list: [
        { id: 'u1', login: 'admin', name: 'Admin Demo', role: 'admin', pw: hashPw('admin', 'demo'), perms: {} },
        {
          id: 'u2', login: 'nick', name: 'Nick Lai', role: 'user', pw: hashPw('nick', 'demo'),
          perms: { dashboard: perm(true, false), assess: perm(true, false), pending: perm(true, true), jobnote: perm(true, true), conversation: perm(true, true), kpi: perm(false, false) },
        },
      ],
    },
    quan_sat: { obs: [] },
  }
}
