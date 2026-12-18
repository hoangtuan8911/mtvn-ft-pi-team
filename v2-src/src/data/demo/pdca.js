// Dữ liệu mẫu tab PDCA: dự án ở các giai đoạn Plan / Do / Check / Action, một dự án đã hoàn thành,
// một dự án có vòng cũ, việc Do quá hạn. Ngày tính theo hôm nay để luôn thấy trạng thái quá hạn.
const day = (offset) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toISOString().slice(0, 10)
}
const ph = (tasks = [], note = '', completedAt = null) => ({ tasks, note, completedAt })
const plan = (id, text) => ({ id, text })
const doItem = (id, text, content, startDate, endDate, leadTime) => ({ id, text, content, startDate, endDate, leadTime })
const chk = (id, text, score, result, note = '') => ({ id, text, score, result, note })

export default function () {
  return {
    projects: [
      {
        id: 'proj_demo_plan',
        title: 'Ace Nguyen — Nâng kỹ năng X-ray Basic Installation',
        member: 'Ace Nguyen',
        focus: 'X-ray Basic Installation',
        currentPhase: 'Plan',
        cycleNumber: 1,
        completed: false,
        cycles: [],
        createdAt: day(-3),
        phases: {
          Plan: ph([plan('t_p1', 'Đọc manual lắp đặt X37'), plan('t_p2', 'Đi kèm 2 job lắp đặt với Nick'), plan('t_p3', 'Tự lắp 1 máy có người giám sát')], 'Ưu tiên khách hàng ở HCM'),
          Do: ph(),
          Check: ph(),
          Action: ph(),
        },
      },
      {
        id: 'proj_demo_do',
        title: 'Ben Pham — Hiệu chuẩn Checkweigher',
        member: 'Ben Pham',
        focus: 'Checkweigher calibration',
        currentPhase: 'Do',
        cycleNumber: 1,
        completed: false,
        cycles: [],
        createdAt: day(-30),
        phases: {
          Plan: ph([plan('t_a', 'Học quy trình hiệu chuẩn'), plan('t_b', 'Thực hành trên máy demo'), plan('t_c', 'Làm 1 job thật')], '', day(-25)),
          Do: ph([
            doItem('t_1_t_a', 'Học quy trình hiệu chuẩn', 'Đọc tài liệu + xem video đào tạo', day(-24), day(-10), '2 tuần'),
            doItem('t_1_t_b', 'Thực hành trên máy demo', 'Hiệu chuẩn 3 lần, ghi kết quả', day(-9), day(-2), '1 tuần'),
            doItem('t_1_t_c', 'Làm 1 job thật', '', '', '', ''),
          ], 'Máy demo chỉ rảnh buổi chiều'),
          Check: ph(),
          Action: ph(),
        },
      },
      {
        id: 'proj_demo_check',
        title: 'Giảm thời gian phản hồi ca hỗ trợ',
        member: '',
        focus: 'Utilization thấp',
        currentPhase: 'Check',
        cycleNumber: 1,
        completed: false,
        cycles: [],
        createdAt: day(-60),
        phases: {
          Plan: ph([plan('t_x', 'Lập lịch trực hotline'), plan('t_y', 'Mẫu trả lời nhanh'), plan('t_z', 'Báo cáo tuần')], '', day(-55)),
          Do: ph([
            doItem('t_2_t_x', 'Lập lịch trực hotline', 'Xoay vòng theo tuần', day(-54), day(-40), '2 tuần'),
            doItem('t_2_t_y', 'Mẫu trả lời nhanh', '10 mẫu cho lỗi thường gặp', day(-40), day(-30), '10 ngày'),
            doItem('t_2_t_z', 'Báo cáo tuần', 'Gửi mỗi thứ Hai', day(-30), day(-5), ''),
          ], '', day(-5)),
          Check: ph([
            chk('t_3_x', 'Lập lịch trực hotline', 8, 'pass', 'Không bỏ sót cuộc gọi'),
            chk('t_3_y', 'Mẫu trả lời nhanh', 4, 'fail', 'Mới dùng 3/10 mẫu'),
            chk('t_3_z', 'Báo cáo tuần', null, null),
          ]),
          Action: ph(),
        },
      },
      {
        id: 'proj_demo_action',
        title: 'Triton Vo — Metal Detector Troubleshooting',
        member: 'Triton Vo',
        focus: 'Metal Detector',
        currentPhase: 'Action',
        cycleNumber: 2,
        completed: false,
        createdAt: day(-40),
        cycles: [
          {
            cycleNumber: 1,
            completedAt: day(-41),
            createdAt: day(-120),
            focus: 'Metal Detector',
            phases: {
              Plan: ph([plan('t_o1', 'Học sơ đồ mạch')], '', day(-115)),
              Do: ph([doItem('t_o2', 'Học sơ đồ mạch', 'Tự học 2 buổi/tuần', day(-114), day(-80), '1 tháng')], '', day(-80)),
              Check: ph([chk('t_o3', 'Học sơ đồ mạch', 5, 'fail', 'Còn nhầm phần cảm biến')], '', day(-60)),
              Action: ph([plan('t_o4', 'Thực hành đo trên board lỗi')], 'Chuyển sang vòng 2', day(-41)),
            },
          },
        ],
        phases: {
          Plan: ph([plan('t_n1', 'Thực hành đo trên board lỗi')], '', day(-35)),
          Do: ph([doItem('t_4_n1', 'Thực hành đo trên board lỗi', 'Đo 5 board lỗi tại xưởng', day(-34), day(-15), '3 tuần')], '', day(-15)),
          Check: ph([chk('t_5_n1', 'Thực hành đo trên board lỗi', 9, 'pass', 'Tìm đúng lỗi 5/5')], '', day(-7)),
          Action: ph([plan('t_n2', 'Tự xử lý ca troubleshooting đầu tiên')]),
        },
      },
      {
        id: 'proj_demo_done',
        title: 'Nick Lai — Đào tạo nội bộ Performance Verification',
        member: 'Nick Lai',
        focus: 'Performance Verification',
        currentPhase: 'Action',
        cycleNumber: 1,
        completed: true,
        cycles: [],
        createdAt: day(-90),
        phases: {
          Plan: ph([plan('t_d1', 'Soạn slide đào tạo'), plan('t_d2', 'Tổ chức buổi đào tạo')], '', day(-85)),
          Do: ph([
            doItem('t_6_d1', 'Soạn slide đào tạo', '20 slide', day(-84), day(-70), '2 tuần'),
            doItem('t_6_d2', 'Tổ chức buổi đào tạo', 'Buổi chiều thứ Sáu', day(-65), day(-65), '1 ngày'),
          ], '', day(-60)),
          Check: ph([chk('t_7_d1', 'Soạn slide đào tạo', 9, 'pass'), chk('t_7_d2', 'Tổ chức buổi đào tạo', 7, 'pass', 'Team đánh giá tốt')], '', day(-50)),
          Action: ph([plan('t_d3', 'Quay video buổi đào tạo cho người mới')], 'Đạt mục tiêu', day(-45)),
        },
      },
    ],
  }
}
