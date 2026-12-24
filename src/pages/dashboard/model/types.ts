import type { AppIconName } from '@/shared/types/icon'

/** Приложения внутри одного: фитнес, рабочие часы и архитектура жизни. У каждого свои вкладки. */
export type AppKey = 'fit' | 'work' | 'life'

export type FitTabKey = 'today' | 'nutrition' | 'workouts' | 'progress' | 'photos'
export type WorkTabKey = 'today' | 'history' | 'weeks' | 'charts' | 'projects'
export type LifeTabKey = 'hero' | 'overview'
export type DashboardTabKey = FitTabKey | WorkTabKey | LifeTabKey

export interface DashboardTab<K extends DashboardTabKey = DashboardTabKey> {
  key: K
  label: string
  icon: AppIconName
}

export interface DashboardApp {
  key: AppKey
  label: string
  description: string
  icon: AppIconName
  /** Имя маршрута приложения (вкладка — параметр :tab). */
  routeName: 'dashboard' | 'work' | 'life'
  /** Вкладка, с которой приложение открывается. */
  homeTab: DashboardTabKey
}

export type NutritionView = 'diary' | 'products'

/** Шторка ввода, открытая поверх экрана. */
export type DashboardSheet = 'weight' | 'food' | 'work' | 'life'
