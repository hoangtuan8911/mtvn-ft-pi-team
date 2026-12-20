# Field Tech PI Dashboard v2 (mã nguồn)

Mã nguồn viết lại của app Field Tech PI Dashboard v2. Bản build nằm ở gốc repo (`../index.html`, `../app/`, logo) và chạy tại link chính
`https://hoangtuan8911.github.io/mtvn-ft-pi-team/`. Link cũ `/v2/` tự chuyển về link chính.
App cũ (bản build trước khi viết lại) giữ ở `../old/` và nhánh `backup-2026-12-18`.

> **Ghi cloud đang BẬT** (anh Nick duyệt 18/12/2026). App đọc và ghi cùng database Firebase với bản cũ, đúng định dạng cũ.
> An toàn khi ghi: `save()` chỉ ghi khi nguồn là cloud (không phải file / dữ liệu mẫu) và mục đó đã tải xong từ cloud.
> Thao tác lớn (nhập Excel, xóa toàn bộ, khôi phục, nhập cấu trúc kỹ năng) gọi `backupFirst(lý do)` trước; sao lưu lỗi thì dừng.
> Cài đặt → Sao lưu có nút "Tải toàn bộ dữ liệu cloud (bản gốc)" để giữ bản an toàn trên máy.
> Muốn quay về chỉ đọc: đổi `WRITE_ENABLED = false` trong `src/data/firebase.js`.

## Chạy thử trên máy

```bash
cd v2-src
npm install
npm run dev          # mở http://localhost:5173
# Dữ liệu mẫu, không cần cloud:  http://localhost:5173/?demo=1
#   tài khoản mẫu: admin / demo  (profile Admin),  nick / demo  (profile Field Tech)
npm test             # chạy test logic (node --test), hiện 132 test
npm run smoke        # thử hiển thị mọi tab với dữ liệu mẫu, 3 vai: khách / admin / nick
npm run build        # build ra gốc repo: ../index.html + ../app/ (xóa ../app cũ trước khi build)
```

Sau khi build, commit `v2-src/`, `index.html`, `app/` (và logo nếu đổi) rồi push lên `main`; GitHub Pages tự cập nhật.

## Pop-up "Bản cập nhật mới"

Lần đầu mở app sau mỗi lần cập nhật, người dùng (đã đăng nhập) thấy pop-up ghi thời gian build và **chỉ những mục chưa
thông báo trên máy / trình duyệt đó**. Bấm "Đã hiểu" thì lưu id mới nhất đã xem (localStorage `v2_seen_update`);
lần sau chỉ hiện mục có id lớn hơn. Không có mục mới thì không hiện. Máy mở lần đầu chỉ thấy mục mới nhất.

Mỗi lần deploy có thay đổi người dùng thấy, mở `src/changelog.js` và **thêm một mục mới lên đầu**:
- `id` dạng ngày giờ `'YYYY-MM-DD-HHmm'` (vd `'2026-12-19-0930'`), luôn lớn hơn id cũ; `date`; vài dòng `items` ngắn, tiếng Việt.
- **Không sửa, gộp hay đổi id mục đã deploy**, nếu không máy đã xem sẽ bị hiện lại hoặc bỏ sót.
Logic chọn mục: `src/lib/updateNotice.js`; test kiểm tra id không trùng và giảm dần.

## Cấu trúc thư mục

```
v2-src/
  index.html               trang gốc
  public/                  logo TaKebong
  src/
    main.jsx               khởi động; ?demo=1 thì nạp dữ liệu mẫu
    App.jsx                khung app: header, menu, nạp tab theo tên
    changelog.js           ghi chú cập nhật cho pop-up "Bản cập nhật mới"
    data/
      firebase.js          kết nối Firebase, WRITE_ENABLED, listen / readOnce / readRootParts (tải bản gốc từng nhánh, bỏ backups/hist) / write / listKeys / removeChildren (xóa từng đợt 500 khóa)
      cloudBackup.js       sao lưu lên backups/* trước thao tác lớn và mỗi ngày 1 bản (dailyBackup); backups/hist chỉ giữ HIST_KEEP=10 bản
      codec.js             định dạng lưu {_json: "..."} giống bản cũ
      collections.js       danh sách mục dữ liệu + cách chuẩn hóa; đọc/ghi file Backup JSON
      DataContext.jsx      useData(): { data, save(path, value), source, status, ... }
      normalize.js         chuẩn hóa user, quyền, skill, session, chat, thông báo
      ids.js               newId, nowIso, today, pushEdit (lịch sử sửa), fmtDateTime
      demo.js, demo/*.js   dữ liệu mẫu (mỗi tab một file demo/<tên>.js nếu cần)
    lib/
      auth.js              băm mật khẩu, canEdit / canShow (giống bản cũ)
      AuthContext.jsx      useAuth(): { sess, isAdmin, users, profiles, login, logout, can(key), canSee(tab), who }
      notify.js            useNotify(): notify(permKey, tab, title, body, extra), notifyLogins(...)
      NavContext.jsx       useNav(): { tab, go(tabId, focus), focus }
      team.js              useTeam(): members, skills, flat skill list, sessions, scores, latest
      scores.js            thang màu điểm chung, nhãn điểm
      excel.js             đọc / ghi file Excel (thư viện xlsx)
      rawJson.js           ghép các nhánh database đọc riêng thành một file JSON (nút "Tải bản gốc")
      <tab>.js             logic thuần của từng tab (không JSX, có test): assess, pendingJobs, issues,
                           sharepoint, conversation, kpi, jobNote, pdca, suggest, progress, settings
    i18n/                  t('chuỗi tiếng Việt') → tiếng Anh khi bấm EN (dict.json)
    ui/ui.jsx              ChipRow, Card, Button, IconButton, Modal, Field, Input, TextArea, Select,
                           Badge, MultiFilter, Segmented, Empty, Stat, useFlash, EditHistory
    ui/RadarChart.jsx      biểu đồ radar SVG
    layout/                Header, Nav (menu 4 nhóm), NotifBell, Clock, LoginModal, HelpModal
    tabs/                  mỗi tab một file; registry.js = danh sách tab + nhóm; help.js = nội dung Hướng dẫn
    tabs/<tab>/            phần giao diện con của tab lớn (assess, pendingJobs, issues, pdca, settings — gồm ProfilesAdmin, UsersAdmin)
  tests/                   <tab>.test.js: test logic (node --test); smoke-render.mjs: thử hiển thị mọi tab
```

### Menu

| Nhóm | Tab (file trong `src/tabs/`) |
|---|---|
| Đội ngũ | Tổng quan `Dashboard`, Chấm điểm `Assess`, Gợi ý `Suggest` (Đi job là bảng màu kiểu Heatmap), Tiến độ `Progress` |
| Công việc | Pending Job `PendingJobs`, Job Note `JobNote`, Issues `Issues`, Sharepoint Job `Sharepoint`, Trao đổi `Conversation` |
| Quản lý | PDCA `Pdca`, KPI `Kpi` |
| Cài đặt | `Settings` |

Thêm tab: tạo file trong `src/tabs/`, khai báo trong `tabs/registry.js` và `PANELS` của `App.jsx`.

## Quy ước khi sửa code

- **Hàng nút / mục con** (menu tab con, mục Cài đặt, chọn người, lựa chọn dạng nút): dùng `<ChipRow>` trong `ui/ui.jsx`.
  Hàng này luôn tự xuống dòng nên trên điện thoại thấy hết, không bắt vuốt ngang; nhóm nào thêm mục cũng tự gọn.
  Không dùng `overflow-x-auto` cho hàng nút. (Bảng số liệu rộng thì vẫn được cuộn ngang.)

- Đọc dữ liệu: `const { data, save } = useData()`. Ghi: `save('pending_jobs', next)` — luôn ghi **cả mục**
  (giống bản cũ). Khi giá trị mới phụ thuộc giá trị cũ và có thể bị gọi liên tiếp (vd thông báo), dùng dạng hàm:
  `save('notifications', (cũ) => mới)`. Không gọi Firebase trực tiếp trong tab.
- Tính toán, chuẩn hóa, nhập Excel… đặt ở `src/lib/<tab>.js` (không JSX) để viết test được; file tab chỉ lo giao diện.
- Quyền: `const { can, sess, who } = useAuth()`; `can('pending')` = được sửa Pending Job theo **Profile**
  đang gán. Ma trận Hiện/Sửa nằm trên profile (`PERM_KEYS` trong `data/normalize.js`), không chỉnh riêng trên user.
- Chữ trên giao diện viết tiếng Việt qua `t('...')`; thêm bản tiếng Anh vào `i18n/dict.json` nếu cần.
- Màu điểm: dùng `scoreColor / scoreBg` trong `lib/scores.js`. Số liệu xấu tô đỏ/cam.
- Icon: `lucide-react`. Không dùng emoji trong giao diện.
- localStorage: chỉ dùng khóa bắt đầu bằng `v2_` (bản cũ dùng `mt4_` trên cùng domain — không đụng vào).
  Đang dùng: `v2_sess` (đăng nhập), `v2_lang`, `v2_jn_cfg` (cột Job Note), `v2_pj_colvis` (cột Pending Job),
  `v2_pending_jobs_rp` (bản sao điểm khôi phục).
- Sửa xong: `npm test`, `npm run smoke`, `npm run build` đều phải qua rồi mới commit.

## Dữ liệu trên Firebase

Database: `teamperformance-a5879` (Realtime Database, asia-southeast1). Mỗi mục lưu dạng
`{ "_json": "<chuỗi JSON của cả mục>" }`. Ghi là ghi đè cả mục (người lưu sau thắng).

| Mục | Nội dung |
|---|---|
| `cfg` | `{ members: [tên], skills: {SBU: {Level: {Category: [skill]}}}, skillCat2: {"SBU‖Lvl‖Cat‖skill": cat2}, skillComm: {"SBU‖Lvl‖Cat‖skill": true}, attItems }` skillComm = skill gắn nhãn Giao tiếp (Cài đặt → Khung kỹ năng); 2 dòng thái độ tự tính "Chuyên môn skill" (0.5E+0.3A+0.2B) / "Job communication" (0.6E+0.4 còn lại) ở `src/lib/attAuto.js`, không lưu vào scores. Skill mới thêm ở Cài đặt → Thành viên & kỹ năng, hoặc admin thêm ngay trong "Chấm nhanh" (không trùng tên skill cùng SBU: findSameSkill). |
| `sessions` | `[{ id, date, cycle, label, members, locked, lockedMembers, note }]` — các đợt chấm điểm (`note`: ghi chú của "Chấm nhanh", hiện ở Tiến độ) |
| `scores` | `{ sessId: { member: { "SBU‖Lvl‖Cat‖skill": điểm, "attitude‖itemId": điểm } } }` (‖ là `\|\|`) |
| `actions` | việc theo người của bản cũ (sheet "Action Items" khi xuất Excel; tab PDCA không dùng) |
| `projects` | dự án PDCA: `{ id, title, member, focus, phase, phases: {Plan,Do,Check,Action: {tasks, note, completedAt}}, cycles, cycleNumber, completed }` |
| `kpis` | danh sách KPI |
| `jobnotes` | ghi chú job |
| `issues` | `{ version: 2, settings: { case_types, activity_types }, customers: {...} }` |
| `pending_jobs` | `{ jobs: [...], lastImport }` |
| `pending_jobs_rp` | `{ points: [...] }` — tối đa 10 điểm khôi phục của Pending Job |
| `sharepoint_jobs` | `{ jobs: [...], iqyUrl }` |
| `conversations` | `{ threads: [...], messages: { threadId: [...] } }` |
| `notifications` | `{ items: [{ id, to, from, title, body, tab, threadId, jobId, odKey, at, read }] }` (giữ 200) |
| `profiles` | `{ list: [{ id, name, isAdmin, perms: { tab: { show, edit } } }], rev }` — quyết định xem/sửa từng tab. Mặc định: Field Tech (`pf_field_tech`), S&D (`pf_sd`), Admin (`pf_admin`). Admin tạo thêm được. |
| `app_users` | `{ list: [{ id, login, name, pw, profileId, role?, perms? }], rev }` — user gán một profile. `role`/`perms` chỉ còn để tương thích dữ liệu cũ; quyền thật lấy từ profile. Migrate: `role===admin` → `pf_admin`, còn lại → `pf_field_tech`. |
| `quan_sat` | `{ obs: [...] }` — dữ liệu app Ghi quan sát nhúng trong tab Chấm điểm |
| `admin_pin` | PIN admin (chuỗi) — bản cũ chỉ lưu, không dùng để đăng nhập |
| `backups/*` | bản sao lưu: latest, prev, meta, hist/<thời điểm>. v2 ghi vào đây trước thao tác lớn và mỗi ngày 1 bản (khi ghi cloud bật), cùng định dạng bản cũ. hist chỉ giữ 10 bản mới nhất (tự xóa bản cũ hơn; admin dọn hết bằng Cài đặt → Sao lưu → Dọn lịch sử sao lưu). App cũ /old/ đã tắt sao lưu tự động 15 phút/lần (18/12/2026), chỉ còn sao lưu trước thao tác lớn |

Mật khẩu lưu dạng băm FNV-1a của `login#matkhau` (xem `lib/auth.js`).

## Bảo mật (chưa xử lý, chờ anh quyết)

Rules của Firebase đang mở (`.read/.write: true`) và app không dùng Firebase Auth, nên ai có link
database đều đọc/ghi được. Muốn khóa cần thêm Firebase Auth rồi đổi Rules — việc này ảnh hưởng cả bản cũ.

## Khác với bản cũ (cố ý)

- Menu gom 13 tab vào 4 nhóm; icon thay emoji; một thang màu điểm chung.
- Không có quyền sửa (theo Profile) thì tab ở chế độ xem thật sự (bản cũ chỉ hiện dòng nhắc mà vẫn cho sửa).
- Phân quyền theo Profile (Field Tech / S&D / Admin + profile tự tạo), không còn tick Hiện/Sửa trên từng user.
- Form sửa nằm trong hộp thoại và lưu khi bấm Lưu (bản cũ ghi cloud sau mỗi phím gõ ở vài chỗ).
- Xuất Excel điểm: ô chưa chấm để trống (bản cũ ghi 0, nhập lại thành điểm 0). Xuất / nhập Excel điểm ở tab Chấm điểm.
- Lưu `cfg` luôn giữ `attItems` (bản cũ làm mất phần này khi lưu thành viên / skill).
- Thông báo gửi cho nhiều người được ghi một lần (bản cũ ghi trong vòng lặp nên chỉ người cuối nhận được).
- Chưa làm: khôi phục từ `backups/*` ngay trong v2 (bản cũ có nút Restore Cloud). Hiện khôi phục bằng file JSON.
