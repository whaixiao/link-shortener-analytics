import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // En GitHub Pages la app vive en /link-shortener-analytics/; en local, en la raíz
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
})
