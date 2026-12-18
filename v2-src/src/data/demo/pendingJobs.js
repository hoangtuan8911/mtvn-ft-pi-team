// Dữ liệu mẫu tab Pending Job (?demo=1). Dữ liệu giả, đủ các trạng thái:
// quá hạn, sắp tới hạn, đúng hạn hôm nay, đã xong, Completed, ngoài nhóm PI, nhiều người phụ trách.
const day = (offset) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const act = (id, off, person, content, extra = {}) => ({ id, date: day(off), person, content, leadTime: '', done: false, doneDate: '', ...extra })

export default function () {
  const jobs = [
    {
      id: 'pj_demo_1', stt: '1', woStatus: 'Job Incomplete', woType: 'Corrective Maintenance', woNumber: '40012345',
      shipTo: 'Công ty Thực phẩm An Phú', model: 'X-ray X34', serials: ['XR34-0012'], jobDescription: 'Máy báo lỗi detector, ảnh nhiễu.',
      territory: 'VN-HCM-PI', city: 'Bình Dương', ftHost: 'Nick Lai', ftSupport: 'Ace Nguyen', startDate: day(-20),
      actions: [
        act('pj_demo_a1', -3, 'Nick Lai', 'Chờ báo giá detector từ nhà máy.', { leadTime: day(-1) }), // quá hạn 1 ngày
        act('pj_demo_a2', -10, 'Ace Nguyen', 'Đã kiểm tra onsite, nghi detector hỏng.'),
      ],
      history: [], edits: [{ at: day(-20) + ' 09:00:00', who: 'Nick Lai', what: 'tạo job' }],
    },
    {
      id: 'pj_demo_2', stt: '2', woStatus: 'Job Incomplete', woType: 'Installation', woNumber: '40012388',
      shipTo: 'Nhà máy Nước giải khát Sông Xanh', model: 'Checkweigher C35', serials: ['CW35-1001', 'CW35-1002'],
      jobDescription: 'Lắp đặt 2 checkweigher trên line 3.', territory: 'VN-HCM-PI', city: 'Long An', ftHost: 'Ben Pham',
      ftSupport: 'Triton Vo, David Phu', startDate: day(-5),
      actions: [
        act('pj_demo_a3', -1, 'Ben Pham', 'Khách hẹn mặt bằng sẵn sàng.', { leadTime: day(3) }), // còn 3 ngày
        act('pj_demo_a4', -2, 'Triton Vo', 'Gửi lịch lắp đặt cho khách.', { leadTime: day(0) }), // tới hạn hôm nay
      ],
      history: [], edits: [],
    },
    {
      id: 'pj_demo_3', stt: '3', woStatus: 'Job Incomplete', woType: 'Preventive Maintenance', woNumber: '40012401',
      shipTo: 'Công ty Bánh kẹo Hòa Bình', model: 'Metal Detector Profile', serials: [], jobDescription: 'PM định kỳ quý 4.',
      territory: 'VN-HN-PI', city: 'Hà Nội', ftHost: 'David Phu', ftSupport: '', startDate: day(-12),
      actions: [
        act('pj_demo_a5', -12, 'David Phu', 'Đã đặt lịch PM.', { leadTime: day(-8), done: true, doneDate: day(-9) }), // xong sớm
        act('pj_demo_a6', -4, 'David Phu', 'Chờ khách xác nhận ngày dừng line.', { leadTime: day(-6) }), // quá hạn 6 ngày
      ],
      history: [
        { ...act('pj_demo_a7', -11, 'David Phu', 'Ghi nhầm job'), deletedAt: new Date().toISOString(), deletedBy: 'admin' },
      ],
      edits: [{ at: day(-4) + ' 15:30:00', who: 'admin', what: 'xóa action' }],
    },
    {
      id: 'pj_demo_4', stt: '4', woStatus: 'Completed', woType: 'Corrective Maintenance', woNumber: '40012299',
      shipTo: 'Công ty Sữa Đồng Nai', model: 'Checkweigher C33', serials: ['CW33-0456'], jobDescription: 'Thay load cell.',
      territory: 'VN-HCM-PI', city: 'Đồng Nai', ftHost: 'Ace Nguyen', ftSupport: 'Nick Lai', startDate: day(-40),
      actions: [act('pj_demo_a8', -30, 'Ace Nguyen', 'Đã thay load cell, máy chạy ổn.', { leadTime: day(-28), done: true, doneDate: day(-27) })],
      history: [], edits: [],
    },
    {
      id: 'pj_demo_5', stt: '5', woStatus: 'Job Incomplete', woType: 'Corrective Maintenance', woNumber: '40012420',
      shipTo: 'Công ty Cân Miền Trung', model: 'Bench scale', serials: [], jobDescription: 'Cân sai số.',
      territory: 'VN-DN-LAB', city: 'Đà Nẵng', ftHost: 'Triton Vo', ftSupport: '', startDate: day(-2),
      actions: [],
      history: [], edits: [],
    },
  ]
  return {
    pending_jobs: {
      jobs,
      lastImport: { at: new Date(Date.now() - 86400000).toISOString(), file: 'Pending_report.xlsx', by: 'Nick Lai', wo: 4, added: 1, updated: 3, completed: 1, skipped: 2 },
    },
  }
}
