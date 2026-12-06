import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // 相對路徑：部署到 GitHub Pages 的 /<repo>/ 子路徑時資源才載得到
  base: './',
  plugins: [react(), tailwindcss()],
})
