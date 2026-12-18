// Dữ liệu mẫu tab Issues: đủ trạng thái case (Pending, quá hạn > 7 ngày, Fixed) và activity
// (còn hạn, đến hạn, quá hạn, xong sớm / muộn, không có hạn). Ngày tính lùi từ hôm nay.
const day = (offset) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
const log = (who, what, offset) => ({ at: day(offset) + ' 09:00:00', who, what })
const act = (id, o) => ({
  id, date: day(0), activity: '', activity_type: 'Other', wo_number: '', pic: '', lead_time: '', result: '',
  image_url: '', images: [], applies_to: [], task_done: false, done_date: '', ...o,
})

export default function () {
  return {
    issues: {
      version: 2,
      settings: {
        case_types: ['Inbound Call', 'Customer Support', 'Other'],
        activity_types: ['Remote Support', 'Onsite', 'Depot', 'Email to factory', 'Follow', 'Other'],
      },
      customers: {
        'Công ty Thực phẩm An Bình': {
          cases: {
            iss_demo_1: {
              title: 'Máy dò kim loại báo lỗi Balance liên tục',
              case_type: 'Inbound Call',
              status: 'Pending',
              created_at: day(-12),
              case_link: 'https://example.com/case/iss_demo_1',
              devices: [
                { device_id: 'dv_1', device: 'Metal Detector M30', serial: 'MD-1001', status: 'Pending' },
                { device_id: 'dv_2', device: 'Metal Detector M30', serial: 'MD-1002', status: 'Fixed' },
              ],
              activities: [
                act('a_1', { date: day(-11), activity: 'Hướng dẫn khách kiểm tra cáp đầu dò qua điện thoại', activity_type: 'Remote Support', pic: 'Nick Lai', lead_time: day(-9), task_done: true, done_date: day(-10), lead_delta_days: -1, result: 'Lỗi vẫn còn' }),
                act('a_2', { date: day(-6), activity: 'Đi onsite thay board điều khiển', activity_type: 'Onsite', pic: 'Ace Nguyen', wo_number: 'WO-5521', lead_time: day(-2) }),
                act('a_3', { date: day(-1), activity: 'Gửi mail nhà máy hỏi linh kiện thay thế', activity_type: 'Email to factory', pic: 'Nick Lai', lead_time: day(4) }),
              ],
              edit_log: [log('Admin Demo', 'thêm activity', -1), log('Admin Demo', 'tạo case', -12)],
            },
            iss_demo_2: {
              title: 'Cân kiểm tra lệch khối lượng',
              case_type: 'Customer Support',
              status: 'Fixed',
              created_at: day(-30),
              case_link: '',
              devices: [{ device_id: 'dv_3', device: 'Checkweigher C35', serial: 'CW-2001', status: 'Fixed' }],
              activities: [
                act('a_4', { date: day(-28), activity: 'Hiệu chuẩn lại loadcell', activity_type: 'Onsite', pic: 'Ben Pham', lead_time: day(-29), task_done: true, done_date: day(-27), lead_delta_days: 2, result: 'Đạt' }),
              ],
              edit_log: [log('Admin Demo', 'tạo case', -30)],
            },
          },
        },
        'Nhà máy Nước giải khát Sông Xanh': {
          cases: {
            iss_demo_3: {
              title: 'X-ray không khởi động',
              case_type: 'Inbound Call',
              status: 'Pending',
              created_at: day(-2),
              case_link: '',
              devices: [{ device_id: 'dv_4', device: 'X-ray X37', serial: 'XR-3001', status: 'Pending' }],
              activities: [
                act('a_5', { date: day(-1), activity: 'Gửi bo nguồn về depot kiểm tra', activity_type: 'Depot', pic: 'Triton Vo', lead_time: day(0) }),
                act('a_6', { date: day(0), activity: 'Theo dõi phản hồi khách', activity_type: 'Follow', pic: 'David Phu' }),
              ],
              edit_log: [log('Admin Demo', 'tạo case', -2)],
            },
          },
        },
        'Khách hàng mới (chưa có case)': { cases: {} },
      },
    },
  }
}
