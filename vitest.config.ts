import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

// Отдельно от vite.config.ts — тестам не нужен PWA-плагин. Vue-плагин нужен, чтобы
// тест стора мог импортировать слайс через index.ts, где рядом экспортируются компоненты.
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
