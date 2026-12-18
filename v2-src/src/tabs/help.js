// Nội dung nút Hướng dẫn. Sửa chữ ở đây, không cần đụng code giao diện.
export const HELP_GENERAL = [
  'Menu trên cùng có 4 nhóm: Đội ngũ, Công việc, Quản lý, Cài đặt. Bấm nhóm để hiện các tab bên trong.',
  'Chưa đăng nhập chỉ xem được Tổng quan và Gợi ý. Đăng nhập ở góc phải trên.',
  'Mỗi tài khoản được admin cấp quyền xem / sửa theo từng tab (Cài đặt → Tài khoản & phân quyền).',
  'Chuông góc phải hiện thông báo; bấm vào một thông báo để mở đúng job hoặc cuộc trò chuyện.',
  'Nút VI / EN đổi ngôn ngữ giao diện.',
  'Số liệu xấu (điểm thấp, job quá hạn…) được tô đỏ / cam để dễ thấy.',
  'Thang điểm chung: 0–2 đỏ, 3–4 cam, 5–6 vàng, 7–8 xanh lá, 9–10 xanh đậm.',
  'Không có quyền sửa một tab thì tab đó ở chế độ xem: các nút sửa / xóa / nhập bị ẩn.',
]

// Hướng dẫn riêng từng tab (khóa = id tab trong registry.js)
export const HELP = {
  dashboard: [
    'Xem nhanh điểm kỹ năng và thái độ của cả đội theo đợt chấm mới nhất có điểm.',
    'Lọc SBU / Level / Category / người ở thanh lọc trên cùng; dòng dưới thanh lọc cho biết số liệu lấy từ đợt nào.',
    'Biểu đồ đổi được kiểu xem: radar, theo Level, theo SBU, từng skill.',
    'Chưa có điểm thì bấm "Chấm điểm lần đầu" để sang tab Chấm điểm.',
  ],
  assess: [
    'Chọn đợt chấm ở ô "Đợt chấm" (mặc định đợt mới nhất). "Tạo đợt mới" tự chép điểm đợt trước, hoặc lấy điểm từ file Excel nếu gắn file.',
    'Chọn người ở hàng tên. Số bên cạnh là số mục đã chấm, chấm cam là còn điểm chưa lưu.',
    'Lọc SBU / Level / Category để chỉ hiện nhóm kỹ năng cần chấm. Phần Thái độ luôn ở cuối trang.',
    'Chọn điểm 0–10 trong ô (bấm đúp để gõ số, hoặc dùng nút − / +). Đỏ / cam là điểm thấp.',
    'Bấm "Lưu & khóa [tên]" cho từng người, hoặc "Lưu & khóa cả đợt" khi xong. Đã khóa thì không sửa được, muốn chấm lại phải tạo đợt mới.',
    '"Xuất Excel" / "Nhập Excel" (admin) để tải hoặc nạp điểm của nhiều đợt. Tab con "Quan sát Team" để ghi nhanh quan sát hằng ngày.',
  ],
  suggest: [
    'Chọn "Đi job", lọc SBU / Level / Category rồi tick skill cần cho job: mỗi skill hiện danh sách người xếp từ điểm cao đến thấp; chọn nhiều skill thì có thêm dòng Tổng.',
    'Chọn "Training" để xem mỗi người còn skill nào dưới 7, kèm gợi ý hướng đào tạo.',
    'Phần Tóm tắt cho biết ai cần ưu tiên và skill nào nhiều người cùng yếu.',
    'Mọi số liệu lấy từ đợt chấm mới nhất có điểm.',
  ],
  heatmap: [
    'Bảng màu điểm của từng skill theo từng người, đợt chấm mới nhất. Đỏ / cam là điểm thấp, xanh là điểm cao, "—" là chưa chấm.',
    'Lọc SBU / Level / Category để thu gọn bảng. Trên điện thoại kéo ngang để xem thêm người.',
  ],
  progress: [
    'Xem điểm trung bình kỹ năng thay đổi qua các đợt: theo người, toàn đội, theo SBU và theo Level.',
    'Lọc một người để xem tiến độ từng SBU của người đó. Bảng cuối trang chuyển cột được "Theo SBU / Theo người".',
    'Người có quyền Tiến độ bấm thùng rác để xóa một đợt chấm; điểm của đợt đó bị xóa theo.',
  ],
  pendingjobs: [
    'Bảng là các Work Order chưa xong. Dòng tô đỏ là job có action quá hạn. Bấm một dòng để xem chi tiết (trên điện thoại mở trang chi tiết, có nút quay lại).',
    'Bấm tiêu đề cột để lọc như Excel. "Incomplete" và "PI Only" lọc nhanh, "Bỏ lọc" để xem tất cả, "Cột" để ẩn / hiện cột.',
    'Import Excel nhận report CRM hoặc file Pending Job. Dữ liệu được gộp: không xóa WO đang có, giữ Ship to và action đã nhập trên web.',
    'Ở chi tiết job: nhập action, chọn hạn nếu cần theo dõi, bấm "Thêm action" (hoặc Ctrl+Enter). Tick Done khi xong; action quá hạn hiện đỏ và gửi thông báo.',
    'App tự lưu tối đa 10 điểm khôi phục trước mỗi lần import / sửa / xóa. Bấm "Khôi phục" để đưa dữ liệu về trước đó.',
    'Xóa action và xóa toàn bộ chỉ dành cho admin.',
  ],
  jobnote: [
    '"Thêm ghi chú" để ghi kinh nghiệm theo SBU và loại job; bút chì để sửa, thùng rác để xóa.',
    'Ô tìm kiếm tìm trong mọi cột; các nút bên dưới lọc nhanh theo SBU (hoặc cột dropdown khác).',
    'Trong form, Ctrl+Enter để lưu. Admin có nút "Cấu hình cột" để đổi tên cột, kiểu nhập và danh sách lựa chọn (lưu trên trình duyệt đang dùng).',
  ],
  issues: [
    'Chọn khách hàng → case → xem thiết bị và các activity. Trên điện thoại dùng nút mũi tên để quay lại.',
    'Bộ lọc trên cùng chọn Pending / Quá hạn / Xong. Case Pending tạo quá 7 ngày bị tô đỏ là quá hạn.',
    '"+ Case" để tạo case; "Sửa" để đổi tiêu đề, loại, trạng thái, link thư mục và thiết bị (mọi thiết bị Fixed thì case tự Fixed).',
    '"+ Activity" để ghi việc đã làm, đặt hạn, gắn ảnh (chọn từ máy hoặc dán Ctrl+V). Tick "Xong" khi hoàn thành; đỏ là quá hạn, cam là còn hạn.',
    '"Xuất Excel" tải 2 sheet Cases và Activities. "Đồng bộ dữ liệu cũ" nhập file JSON của app cũ, chỉ thêm mục chưa có.',
  ],
  sharepoint: [
    'Mở file .iqy bằng Excel → Save as .xlsx → bấm "Nhập Excel". Job có trong file là Pending, job không còn trong file tự chuyển Completed.',
    'Gõ vào ô dưới tiêu đề mỗi cột để lọc. Ngày bắt đầu tô đỏ là job đã qua ngày mà vẫn Pending.',
    'Bấm một job để xem chi tiết; ghi action rồi nhấn Enter. Chỉ admin xóa được action, action đã xóa vẫn xem lại được.',
  ],
  conversation: [
    'Chọn "Tất cả tài khoản" để nhắn cả nhóm, hoặc bấm tên một người để chat riêng.',
    'Enter để gửi, Shift+Enter để xuống dòng. Số đỏ là số tin chưa đọc.',
    'Gõ "@tên" (vd @gary) để giao việc; người đó nhận thêm thông báo "Được giao việc".',
    '"Xóa hội thoại" là bỏ phiếu: chỉ xóa khi mọi người trong hội thoại cùng đồng ý; bấm lại để hủy phiếu.',
  ],
  actions: [
    'Bấm "Dự án mới": nhập tên, chọn thành viên (hoặc Cả team) và trọng tâm cần cải tiến.',
    'Plan: liệt kê kế hoạch. "Chuyển sang Do" tự tạo danh sách việc từ các kế hoạch.',
    'Do: điền nội dung, ngày bắt đầu / kết thúc, lead-time. Việc quá ngày kết thúc tô đỏ.',
    'Check: chấm 0–10 và chọn Đạt / Chưa đạt. Action: ghi việc tiếp theo cho vòng sau.',
    '"Hoàn thành vòng" rồi "Bắt đầu vòng mới" để lưu vòng vào lịch sử. Nút "Báo cáo" tổng hợp các vòng.',
  ],
  kpi: [
    '"Thêm KPI": nhập tên, target, đơn vị, trọng số, chọn cao hơn hay thấp hơn là tốt. Tổng trọng số nên bằng 100%.',
    'Chọn đợt (tháng), mở một KPI, nhập số liệu từng người; % target tự tính (đỏ là dưới 80%).',
    'Chọn điểm 0–10 cho từng người, hoặc bấm "Tự tính điểm cả team".',
    '"Xem kết quả" để xem điểm tổng có trọng số theo Tháng / Quý / Năm.',
  ],
  settings: [
    '"Tài khoản của tôi": đổi mật khẩu (ít nhất 4 ký tự).',
    'Admin: "Thành viên & kỹ năng" để thêm / xóa người và sửa khung kỹ năng; bấm tên để đổi, X hoặc thùng rác để xóa; mọi thay đổi tự lưu.',
    '"Tài khoản & phân quyền": chọn một người, đặt lại mật khẩu, tick Hiện / Sửa cho từng tab. Admin cũng bỏ chọn "Hiện" ở tài khoản của mình để ẩn bớt tab cho gọn.',
    '"Sao lưu / Khôi phục": tải file JSON về máy; "Mở file để xem" chỉ hiện trong trình duyệt; "Khôi phục" ghi đè dữ liệu và luôn hỏi lại trước khi ghi.',
    'Nên tải file sao lưu trước khi khôi phục hoặc nhập Excel.',
  ],
}
