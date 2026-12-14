import type { DashboardApp } from '../model/types'

export const DASHBOARD_APPS: DashboardApp[] = [
  {
    key: 'fit',
    label: 'Фитнес',
    description: 'Вес, питание, тренировки',
    icon: 'workouts',
    routeName: 'dashboard',
    homeTab: 'today',
  },
  { key: 'work', label: 'Работа', description: 'Часы по проектам, стрик', icon: 'briefcase', routeName: 'work', homeTab: 'today' },
  { key: 'life', label: 'Жизнь', description: 'Аспекты жизни и цели', icon: 'compass', routeName: 'life', homeTab: 'overview' },
]
