import type { DashboardTab, FitTabKey, NutritionView, WorkTabKey } from '../model/types'

export const FIT_TABS: DashboardTab<FitTabKey>[] = [
  { key: 'today', label: 'Сегодня', icon: 'today' },
  { key: 'nutrition', label: 'Питание', icon: 'nutrition' },
  { key: 'workouts', label: 'Тренировки', icon: 'workouts' },
  { key: 'progress', label: 'Прогресс', icon: 'analytics' },
  { key: 'photos', label: 'Фото', icon: 'photos' },
]

export const WORK_TABS: DashboardTab<WorkTabKey>[] = [
  { key: 'today', label: 'Сегодня', icon: 'today' },
  { key: 'history', label: 'История', icon: 'calendar' },
  { key: 'weeks', label: 'Недели', icon: 'weeks' },
  { key: 'charts', label: 'Графики', icon: 'analytics' },
  { key: 'projects', label: 'Проекты', icon: 'folder' },
]

export const NUTRITION_VIEWS: { value: NutritionView; label: string }[] = [
  { value: 'diary', label: 'Рацион' },
  { value: 'products', label: 'Продукты' },
]
