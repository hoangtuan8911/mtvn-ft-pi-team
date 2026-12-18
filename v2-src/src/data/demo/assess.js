// Dữ liệu mẫu cho tab con Quan sát Team (mục quan_sat). engId = tên người trong đội. Không phải dữ liệu thật.
export default function () {
  return {
    quan_sat: {
      obs: [
        { id: 'qs_demo_1', engId: 'Nick Lai', cat: 'cm', content: 'Tự xử lý lỗi cân động, không cần hỗ trợ', score: 8, note: '', date: '2026-11-20' },
        { id: 'qs_demo_2', engId: 'Nick Lai', cat: 'gt', content: 'Báo cáo khách hàng rõ ràng', score: 7, note: '', date: '2026-12-02' },
        { id: 'qs_demo_3', engId: 'Ace Nguyen', cat: 'kl', content: 'Đến trễ 30 phút, không báo trước', score: 3, note: 'Đã nhắc', date: '2026-12-05' },
        { id: 'qs_demo_4', engId: 'Ben Pham', cat: 'cm', content: 'Chưa tìm được tài liệu hướng dẫn máy X-ray', score: 4, note: '', date: '2026-12-08' },
        { id: 'qs_demo_5', engId: 'Triton Vo', cat: 'gt', content: 'Bàn giao thông tin đầy đủ cho ca sau', score: 9, note: '', date: '2026-12-10' },
      ],
    },
  }
}
