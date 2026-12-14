import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      // prompt: новая версия ждёт, пока формы пустые (см. app/providers/pwa), а не
      // перезагружает страницу сама посреди ввода.
      registerType: 'prompt',
      manifest: {
        name: 'Fit Tracker',
        short_name: 'FitTracker',
        description: 'Личный трекер веса, замеров и тренировок',
        theme_color: '#0f1115',
        background_color: '#0f1115',
        display: 'standalone',
        // Относительные пути — манифест работает и в корне, и в подпапке
        // (GitHub Pages отдаёт сайт с /fit-tracker/, а не с корня домена).
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  css: {
    modules: {
      // В CSS классы пишутся в kebab-case (правило проекта), а в шаблоне
      // доступны как $style.camelCase — без $style['kebab-name'].
      localsConvention: 'camelCaseOnly',
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Клиент Supabase — отдельным файлом: он почти не меняется, браузер и PWA
        // держат его в кэше между обновлениями, а основной бандл не растёт за 500 КБ.
        manualChunks(id) {
          if (id.includes('/node_modules/@supabase/')) return 'supabase'
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
