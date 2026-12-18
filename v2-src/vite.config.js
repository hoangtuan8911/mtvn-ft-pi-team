import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Thời điểm build, giờ VN, dạng dd-mm-yyyy HH:MM. Hiện ở cuối trang ("Last update").
const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hour12: false,
}).formatToParts(new Date()).map(x => [x.type, x.value]))
const BUILD_TIME = `${p.day}-${p.month}-${p.year} ${p.hour}:${p.minute} (UTC+7)`

// Build ra gốc repo (link chính https://hoangtuan8911.github.io/mtvn-ft-pi-team/):
// index.html + logo + quan-sat-embed.js ở gốc, JS/CSS trong thư mục app/.
// Không xóa cả thư mục gốc (emptyOutDir: false); thư mục app/ cũ được xóa ở bước prebuild trong package.json.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  define: { __BUILD_TIME__: JSON.stringify(BUILD_TIME) },
  build: { outDir: '..', emptyOutDir: false, assetsDir: 'app', chunkSizeWarningLimit: 3000 },
})
