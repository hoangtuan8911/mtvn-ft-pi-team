# Field Tech PI — Local MVP (`app-src`)

Bản **viết lại đọc được** để test trên Mac. Chưa gắn Firebase; data nằm **localStorage** (Backup/Restore JSON).

## Chạy trên Mac

```bash
cd app-src
npm install
npm run dev
```

Mở URL Vite in ra (thường `http://localhost:5173`).

### Tài khoản demo

| Login   | Password  | Role  |
|---------|-----------|-------|
| nicklai | admin123  | admin |
| ace     | ft123     | user  |

## Đã có (MVP)

- Đăng nhập local (modal portal, không bị content đè)
- **Tổng quan**: Skills/SBU + Attitude CM · GT · KL
- **Assess**: chấm skill kỹ thuật theo SBU + Attitude 3 nhóm
- Backup / Restore JSON, Reset demo (admin)

## Chưa làm (làm dần)

- Quan sát Team, Pending Job, Heatmap, Progress, Settings đầy đủ…
- Upload GitHub Pages
- Gắn Firebase / đường dẫn data cloud

## Build production (sau này)

```bash
npm run build
```

Output vào `app-src/dist/` — khi ổn mới copy/upload thay bản nén cũ.
