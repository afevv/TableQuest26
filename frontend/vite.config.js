import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { fs: { allow: ['.', '../controller'] } },
  resolve: { dedupe: ['react', '@clerk/react', 'mqtt'] },
})