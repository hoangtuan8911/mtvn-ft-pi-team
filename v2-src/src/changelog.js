// Ghi chú cập nhật — hiện thành pop-up "Bản cập nhật mới" lần đầu mở app sau mỗi lần cập nhật.
// Mỗi máy / trình duyệt chỉ thấy những mục CHƯA hiện ở đó (lưu id mới nhất đã xem ở localStorage 'v2_seen_update').
// Quy tắc:
// - Mỗi lần deploy có thay đổi người dùng thấy: THÊM MỘT MỤC MỚI LÊN ĐẦU danh sách.
// - id = ngày giờ dạng 'YYYY-MM-DD-HHmm' (vd '2026-12-19-0930'), luôn lớn hơn id cũ (so sánh theo chữ).
// - KHÔNG sửa, gộp hay đổi id mục đã deploy: máy đã xem sẽ bị hiện lại hoặc bỏ sót.
// - Viết ngắn, tiếng Việt, theo cách người dùng thấy. Không có mục mới thì pop-up không hiện.
// (Các mục ngày 18/12 dùng id '2026-12-18a/b/d/e/f/g/h/i/j/k/l/m/n' từ trước, vẫn nhỏ hơn mọi id dạng ngày giờ từ 19/12 trở đi.)
export const CHANGELOG = [
  {
    id: '2026-12-20-1325',
    date: '20/12/2026',
    items: ['Điện thoại: đầu trang hiện tên hiển thị và profile của người đang đăng nhập, ngay dưới nhãn Cloud.'],
  },
  {
    id: '2026-12-20-1315',
    date: '20/12/2026',
    items: ['Nút Hướng dẫn có thêm nút "Hướng dẫn cho Scheduler (PDF)": cách xem Tổng quan, Gợi ý → Đi job, Pending Job và Job Note trước khi assign job.'],
  },
  {
    id: '2026-12-20-1245',
    date: '20/12/2026',
    items: [
      'Cài đặt: tách mục Profile và Tài khoản. Profile (Field Tech, S&D, Admin — tạo thêm được) quyết định xem/sửa từng tab; tài khoản chỉ gán Profile, không tick quyền riêng.',
      'Chỉ admin tạo/sửa/xóa Profile và Tài khoản. Đổi Profile khi đang đăng nhập → quyền đổi ngay.',
    ],
  },
  {
    id: '2026-12-20-0935',
    date: '20/12/2026',
    items: [
      'Gợi ý → Đi job: thành bảng màu kiểu Heatmap. Cột là người, xếp theo tổng điểm các skill đang chọn: cao bên trái, thấp bên phải. Dòng Tổng ở trên cùng.',
      'Bỏ tab Heatmap (đã gộp vào Gợi ý).',
    ],
  },
  {
    id: '2026-12-20-0925',
    date: '20/12/2026',
    items: ['Tổng quan → Thái độ & Hành vi → Điểm: cột chồng 3 màu Chuyên môn · Giao tiếp · Kỷ luật. Mỗi đoạn = điểm nhóm ÷ 3 nên đỉnh cột là trung bình 3 nhóm (thang 10); chạm vào cột để xem điểm từng nhóm.'],
  },
  {
    id: '2026-12-20-0915',
    date: '20/12/2026',
    items: [
      'Chấm nhanh → Kỷ luật: admin thêm được tiêu chí Kỷ luật mới (không trùng tên, xác nhận rồi chấm luôn); tiêu chí mới áp dụng cho cả đội.',
      'Tổng quan: biểu đồ Radar thái độ chỉ còn 3 trục Chuyên môn · Giao tiếp · Kỷ luật (điểm chung từng nhóm).',
      'Chấm điểm: bỏ tab con Quan sát Team (dữ liệu cũ vẫn giữ trên cloud).',
    ],
  },
  {
    id: '2026-12-20-0900',
    date: '20/12/2026',
    items: ['Chấm nhanh: có nút "Kỷ luật" ở đầu hộp để chấm luôn 3 mục SOP & Safety, Punctuality & Commitment, Proactiveness. Chỉ mục nào đổi điểm mới được lưu.'],
  },
  {
    id: '2026-12-19-0940',
    date: '19/12/2026',
    items: ['Điện thoại: đầu trang có ngày giờ (Ngày: dd/mm/yyyy · Giờ: HH:mm:ss) bên phải nhãn Cloud.'],
  },
  {
    id: '2026-12-18n',
    date: '18/12/2026',
    items: ['Job communication tính theo hệ số: 0.6×TB skill Giao tiếp Expert + 0.4×TB skill Giao tiếp Basic/Advance. Phần chưa chấm tính 0; chưa chấm skill Giao tiếp nào thì để trống.'],
  },
  {
    id: '2026-12-18m',
    date: '18/12/2026',
    items: [
      'Thái độ có thêm 2 dòng tự tính từ điểm skill: "Chuyên môn skill" (nhóm Chuyên môn) = 0.5×TB Expert + 0.3×TB Advance + 0.2×TB Basic, level chưa chấm tính 0; "Job communication" (nhóm Giao tiếp) = TB các skill gắn nhãn Giao tiếp. Hai dòng này tính ngang hàng với các mục chấm tay trên Tổng quan.',
      'Cài đặt → Khung kỹ năng: nút "Giao tiếp" cạnh mỗi skill để gắn nhãn. Skill gắn nhãn không tính vào Chuyên môn skill.',
    ],
  },
  {
    id: '2026-12-18l',
    date: '18/12/2026',
    items: [
      'Chấm điểm: có ô "Tìm skill…" cạnh bộ lọc, gõ từ khóa (không cần dấu) để chỉ hiện skill khớp trong SBU/Level/Category đang lọc.',
      'PDCA → tạo dự án gắn skill: chọn Category và ô "Tìm skill…" để lọc danh sách skill của Level; skill đã chọn vẫn giữ khi bị lọc ẩn.',
    ],
  },
  {
    id: '2026-12-18k',
    date: '18/12/2026',
    items: ['Chấm nhanh: đã chọn SBU thì ô Tìm skill và gợi ý khi thêm skill mới chỉ hiện skill của SBU đó. Gõ nhiều từ thì chỉ hiện skill có đủ các từ.'],
  },
  {
    id: '2026-12-18j',
    date: '18/12/2026',
    items: ['Chấm nhanh: có ô "Tìm skill" trên cùng — gõ từ khóa (không cần dấu) là hiện skill khớp, kèm SBU · Level · Category để bấm chọn. Chọn tay thì thêm bước Category nên danh sách skill ngắn hơn.'],
  },
  {
    id: '2026-12-18i',
    date: '18/12/2026',
    items: ['Chấm nhanh: admin chọn "+ Thêm skill mới", chọn nhóm (Installation, Performance…), gõ tên skill: hiện các skill có từ khóa giống để chọn, chưa có thì bấm "Đây là skill mới", xác nhận (hoặc Hủy để chọn skill có sẵn) rồi chấm luôn. Skill không được trùng skill đã có trong cùng SBU; skill mới áp dụng cho cả đội, người chưa chấm để trống.'],
  },
  {
    id: '2026-12-18h',
    date: '18/12/2026',
    items: ['Sao lưu cloud: tự sao lưu mỗi ngày 1 bản và chỉ giữ 10 bản mới nhất. Bản cũ (/old/) thôi sao lưu 15 phút một lần. Admin có nút Cài đặt → Sao lưu → "Dọn lịch sử sao lưu" để xóa các bản cũ còn tồn.'],
  },
  {
    id: '2026-12-18g',
    date: '18/12/2026',
    items: ['Tổng quan: nút "Chấm nhanh" trên thẻ mỗi người — chọn 1 skill, đổi điểm, ghi chú ngắn. Lưu thành một đợt chấm nhỏ, Tổng quan cập nhật ngay, Tiến độ giữ lịch sử và ghi chú.'],
  },
  {
    id: '2026-12-18f',
    date: '18/12/2026',
    items: ['"Tải bản gốc" có thanh % tiến trình, không tải kèm lịch sử sao lưu tự động của bản cũ (rất nặng), chỉ báo số bản.'],
  },
  {
    id: '2026-12-18e',
    date: '18/12/2026',
    items: ['Cài đặt → Sao lưu → "Tải bản gốc": đọc cloud từng phần và hiện tiến trình, không còn báo lỗi quá 60 giây.'],
  },
  {
    id: '2026-12-18d',
    date: '18/12/2026',
    items: [
      'Trên điện thoại: các mục con của mọi nhóm (Đội ngũ, Công việc, Quản lý, Cài đặt) và hàng chọn người trong Chấm điểm tự xuống dòng, thấy hết mà không cần vuốt ngang.',
    ],
  },
  {
    id: '2026-12-18b',
    date: '18/12/2026',
    items: ['Nút tải lại trang (mũi tên tròn) trên thanh trên cùng: bấm để lấy bản mới nhất khi mở từ bookmark hoặc màn hình chính.'],
  },
  {
    id: '2026-12-18a',
    date: '18/12/2026',
    items: [
      'Admin có thể ẩn / hiện từng tab cho mình (Cài đặt).',
      'Chấm điểm: tạo đợt mới chỉ cần chọn người, không chọn PDCA nữa. Điểm hiện tại được điền sẵn, chỉ sửa điểm thay đổi.',
      'Chấm điểm: ô nào khác đợt trước sẽ có chữ "cũ: x" để biết điểm trước đó.',
      'Tổng quan: điểm trung bình của nhóm Chuyên môn / Giao tiếp / Kỷ luật hiện to và rõ hơn điểm chi tiết.',
      'PDCA: khi tạo mới chọn SBU, Level và các skill. Chấm ở bước Check sẽ ghi vào một đợt chấm mới và cập nhật Tổng quan.',
      'Sao lưu: nút "Tải bản gốc" sửa lại, bấm 1 lần để đọc cloud rồi bấm "Lưu file".',
    ],
  },
]
