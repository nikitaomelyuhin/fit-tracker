import type { DashboardApp } from '../model/types'

export const DASHBOARD_APPS: DashboardApp[] = [
  { key: 'fit', label: 'Фитнес', description: 'Вес, питание, тренировки', icon: 'workouts', routeName: 'dashboard' },
  { key: 'work', label: 'Работа', description: 'Часы по проектам, стрик', icon: 'briefcase', routeName: 'work' },
]
