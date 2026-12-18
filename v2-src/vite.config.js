import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Build ra thư mục ../v2 để GitHub Pages phục vụ ở /mtvn-ft-pi-team/v2/
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: { outDir: '../v2', emptyOutDir: true, chunkSizeWarningLimit: 3000 },
})
