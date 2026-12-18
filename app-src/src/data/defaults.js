/** Default seed data for local MVP (no Firebase yet). */

export const ATT_GROUPS = [
  { id: 'cm', label: 'Chuyên môn', color: '#2563eb', bg: '#eff6ff' },
  { id: 'gt', label: 'Giao tiếp', color: '#7c3aed', bg: '#f5f3ff' },
  { id: 'kl', label: 'Kỷ luật', color: '#ea580c', bg: '#fff7ed' },
]

export const ATT_ITEMS = [
  { id: 'speed', group: 'cm', label: 'Tốc độ công việc', desc: 'Làm đúng thời gian chuẩn' },
  { id: 'docs', group: 'cm', label: 'Tài liệu', desc: 'Tìm & dùng manual' },
  { id: 'solve', group: 'cm', label: 'Tự xử lý vấn đề', desc: 'Xử lý độc lập' },
  { id: 'report', group: 'cm', label: 'Chất lượng báo cáo', desc: 'Đủ, đúng, rõ' },
  { id: 'gt_customer', group: 'gt', label: 'Giao tiếp khách / site', desc: 'Rõ ràng, tôn trọng với khách/site' },
  { id: 'gt_team', group: 'gt', label: 'Phối hợp team', desc: 'Báo cáo / hỏi kịp đồng nghiệp' },
  { id: 'gt_handover', group: 'gt', label: 'Bàn giao thông tin', desc: 'Truyền đạt đủ khi giao ca / nhờ việc' },
  { id: 'kl_sop', group: 'kl', label: 'Tuân thủ SOP / an toàn', desc: 'Làm đúng quy trình và an toàn' },
  { id: 'kl_time', group: 'kl', label: 'Đúng giờ / cam kết', desc: 'Đến đúng giờ, giữ deadline' },
  { id: 'proactive', group: 'kl', label: 'Chủ động', desc: 'Tự học / làm trước khi được nhắc' },
]

/** Simplified skill tree: SBU → Level → Category → items */
export const DEFAULT_SKILLS = {
  'Metal Detector': {
    Basic: {
      Installation: [
        'Đấu điện nguồn và tín hiệu I/O',
        'Cấu hình thông số máy',
        'Cài đặt sản phẩm và tự học',
        'Đào tạo vận hành cho khách hàng',
      ],
      Performance: ['Kiểm tra độ nhạy', 'Xử lý false reject cơ bản'],
    },
    Advanced: {
      Calibration: ['Hiệu chuẩn theo chuẩn', 'Training delivery cho junior FTs'],
    },
  },
  Checkweigher: {
    Basic: {
      Installation: ['Lắp đặt cơ bản', 'Đào tạo vận hành cho khách hàng'],
      Performance: ['Hiệu chỉnh cân', 'Kiểm tra reject'],
    },
  },
  'X-ray': {
    Basic: {
      Installation: ['Setup cơ bản', 'Đào tạo an toàn bức xạ cho site'],
      Performance: ['Kiểm tra hình ảnh', 'Tối ưu sensitivity'],
    },
  },
}

export const DEFAULT_MEMBERS = [
  'Ace Nguyen',
  'Ben Pham',
  'Triton Vo',
  'David Phu',
  'Wind Pham',
]

/** Demo users for local login only */
export const DEFAULT_USERS = [
  { login: 'nicklai', name: 'Nick Lai', role: 'admin', password: 'admin123' },
  { login: 'ace', name: 'Ace Nguyen', role: 'user', password: 'ft123' },
]

export function emptySession() {
  const today = new Date().toISOString().slice(0, 10)
  return {
    id: `s_${Date.now()}`,
    label: `Session ${today}`,
    date: today,
    cycle: 1,
  }
}

export function blankScores() {
  return {}
}

export function createInitialData() {
  const session = emptySession()
  return {
    version: 1,
    members: [...DEFAULT_MEMBERS],
    skills: structuredClone(DEFAULT_SKILLS),
    attItems: ATT_ITEMS.map((x) => ({ ...x })),
    users: DEFAULT_USERS.map((u) => ({ ...u })),
    sessions: [session],
    scores: { [session.id]: {} },
    updatedAt: new Date().toISOString(),
  }
}
