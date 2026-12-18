// Dữ liệu mẫu tab Job Note (cột mặc định: sbu, jobtype, note, remark). Có dòng thiếu ô để thấy trạng thái trống.
export default function () {
  return {
    jobnotes: [
      { id: 'jn_demo_1', sbu: 'X-ray', jobtype: 'Preventive Maintenance', note: 'Kiểm tra giờ chạy tube trước khi PM.\nMang theo bộ test piece.', remark: 'Khách yêu cầu báo trước 2 ngày' },
      { id: 'jn_demo_2', sbu: 'Metal Detector', jobtype: 'Troubleshooting', note: 'Báo lỗi balance: kiểm tra rung từ băng tải bên cạnh trước.', remark: '' },
      { id: 'jn_demo_3', sbu: 'Checkweigher', jobtype: 'Installation', note: 'Cân chỉnh tốc độ băng tải theo tốc độ line thực tế.', remark: 'Cần quyền vào phòng sạch' },
      { id: 'jn_demo_4', sbu: 'Checkweigher', jobtype: 'Performance Verification', note: '', remark: 'Dùng quả cân chuẩn M1' },
      { id: 'jn_demo_5', sbu: 'TNL', jobtype: 'Other', note: 'Ghi lại serial máy in nhãn trước khi đổi đầu in.', remark: '' },
    ],
  }
}
