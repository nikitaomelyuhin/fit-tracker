import { defineStore } from 'pinia'
import { readCache, writeCache } from '@/shared/lib/offlineCache'
import type { AppKey } from './types'

/** Стартовая страница каждого приложения. */
const HOME_PATHS: Record<AppKey, string> = { fit: '/today', work: '/work/today', life: '/life/overview' }

const LAST_APP_KEY = 'last-app'

/**
 * Какое приложение открыто последним (фитнес, работа или жизнь). Иконка PWA и корень сайта
 * ведут туда, где был в прошлый раз, — а не всегда в фитнес.
 */
export const useDashboardAppStore = defineStore('dashboardApp', {
  state: () => ({ last: readCache<AppKey>(LAST_APP_KEY) ?? ('fit' as AppKey) }),

  getters: {
    homePath: (state): string => HOME_PATHS[state.last] ?? HOME_PATHS.fit,
  },

  actions: {
    remember(app: AppKey) {
      if (this.last === app) return
      this.last = app
      writeCache(LAST_APP_KEY, app)
    },
  },
})
