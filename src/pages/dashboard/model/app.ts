import { defineStore } from 'pinia'
import { readCache, writeCache } from '@/shared/lib/offlineCache'
import type { AppKey } from './types'

const LAST_APP_KEY = 'last-app'

/**
 * Какое приложение открыто последним (фитнес или работа). Иконка PWA и корень сайта
 * ведут туда, где был в прошлый раз, — а не всегда в фитнес.
 */
export const useDashboardAppStore = defineStore('dashboardApp', {
  state: () => ({ last: readCache<AppKey>(LAST_APP_KEY) ?? ('fit' as AppKey) }),

  getters: {
    homePath: (state): string => (state.last === 'work' ? '/work/today' : '/today'),
  },

  actions: {
    remember(app: AppKey) {
      if (this.last === app) return
      this.last = app
      writeCache(LAST_APP_KEY, app)
    },
  },
})
