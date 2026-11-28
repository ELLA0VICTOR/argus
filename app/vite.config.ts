import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: [{ find: /^bigint-buffer$/, replacement: fileURLToPath(new URL('./node_modules/bigint-buffer/dist/browser.js', import.meta.url)) }] },
})
