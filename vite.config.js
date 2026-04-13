import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Tailwind v4 플러그인을 Vite에 연결
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
