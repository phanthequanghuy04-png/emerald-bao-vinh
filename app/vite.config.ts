import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// base '/emerald-bao-vinh/' để deploy lên GitHub Pages project site,
// giống mẫu camping-shop (base '/camping-shop/').
export default defineConfig({
  base: '/emerald-bao-vinh/',
  plugins: [react(), tailwindcss()],
})
