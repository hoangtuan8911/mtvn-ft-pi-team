# Field Tech PI Dashboard v2 · MTVN Field Tech PI Team

Link chính: https://hoangtuan8911.github.io/mtvn-ft-pi-team/

| Thư mục | Nội dung |
|---|---|
| `v2-src/` | Mã nguồn app (React + Vite). Hướng dẫn sửa code: [`v2-src/README.md`](./v2-src/README.md) |
| `index.html`, `app/`, logo, `quan-sat-embed.js` | Bản build của v2 (tạo bằng `npm run build` trong `v2-src/`, đừng sửa tay) |
| `old/` | App cũ (MT Skills Tracker v10, bản build), mở tại `/old/` để dùng tạm khi cần |
| `v2/` | Chỉ chuyển hướng link cũ `/v2/` về link chính |
| `ghi-quan-sat-team/` | App Ghi quan sát Team (trang riêng) |
| `app-src/` | Bản viết lại thử trước đây (không dùng) |
| `assets/` | Logo dùng chung cho `ghi-quan-sat-team/` |
| `tools/` | Script tự động backup trên Mac |

Dữ liệu: Firebase Realtime Database `teamperformance-a5879`, mỗi mục lưu dạng `{_json: "..."}`. v2 và app cũ dùng chung dữ liệu.

## Quay lại app cũ ở link chính

Cách nhanh (dữ liệu không đổi, chỉ đổi giao diện):

```
git mv old/index.html index.html
git mv old/assets/index-*.js old/assets/index-*.css old/assets/quan-sat-embed.js assets/
git commit -m "Quay lại app cũ" && git push
```

Hoặc lấy nguyên trạng từ nhánh `backup-2026-12-18`.

## Firebase Rules

App chưa có Firebase Auth nên Rules đang mở đọc/ghi (`database.rules.json`). Cần làm bảo mật sau.
