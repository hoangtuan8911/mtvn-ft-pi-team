// Dữ liệu mẫu tab Sharepoint Job: job Pending (có / không có action), job Completed, job có action đã xóa.
const day = (offset) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
const at = (offset) => day(offset) + ' 08:30:00'

export default function () {
  return {
    sharepoint_jobs: {
      iqyUrl: 'https://example.sharepoint.com/sites/demo/_vti_bin/owssvr.dll?List=demo',
      jobs: [
        {
          id: 'sj_demo_1', soNumber: '4500123401', euAccount: 'Công ty Thực phẩm An Bình',
          jobDescription: 'Lắp đặt 2 máy dò kim loại line đóng gói', assigned: 'Nick Lai', plannedStart: day(3), jobStatus: 'Pending',
          actions: [{ id: 'sja_1', date: day(-1), person: 'Nick Lai', content: 'Đã xác nhận lịch với khách' }],
          history: [], edits: [{ at: at(-1), who: 'Nick Lai', what: 'thêm action' }],
        },
        {
          id: 'sj_demo_2', soNumber: '4500123402', euAccount: 'Nhà máy Nước giải khát Sông Xanh',
          jobDescription: 'Bảo trì định kỳ X-ray', assigned: 'Ace Nguyen', plannedStart: day(-5), jobStatus: 'Pending',
          actions: [], history: [], edits: [],
        },
        {
          id: 'sj_demo_3', soNumber: '4500123403', euAccount: 'Công ty Bánh kẹo Hoa Mai',
          jobDescription: 'Hiệu chuẩn cân kiểm tra', assigned: 'Ben Pham', plannedStart: day(-20), jobStatus: 'Completed',
          actions: [
            { id: 'sja_2', date: day(-19), person: 'Ben Pham', content: 'Hoàn tất hiệu chuẩn, gửi report' },
          ],
          history: [
            { id: 'sja_3', date: day(-21), person: 'Ben Pham', content: 'Ghi nhầm job', deletedAt: day(-20) + 'T03:00:00.000Z', deletedBy: 'Admin Demo' },
          ],
          edits: [{ at: at(-20), who: 'Admin Demo', what: 'xóa action' }],
        },
        {
          id: 'sj_demo_4', soNumber: '', euAccount: 'Khách lẻ',
          jobDescription: 'Job tạo tay chưa có SO', assigned: 'Triton Vo', plannedStart: day(0), jobStatus: 'Pending',
          actions: [], history: [], edits: [{ at: at(0), who: 'Admin Demo', what: 'tạo job' }],
        },
      ],
    },
  }
}
