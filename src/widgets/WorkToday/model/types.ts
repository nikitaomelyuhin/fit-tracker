import type { WorkLevel } from '@/shared/types/work'

/** Запись часов в списке — с названием и цветом проекта. */
export interface WorkEntryView {
  id: string
  projectName: string
  colorToken: string
  minutes: number
  note: string | null
  pending: boolean
}

/** Отметка порога на полоске дня (позиция в % от топа). */
export interface WorkScaleTick {
  key: string
  /** «2 ч» — подпись под засечкой. */
  hoursLabel: string
  percent: number
}

/** Стрик на уровень: дни подряд, где набрано не меньше порога уровня. */
export interface WorkLevelStreak {
  level: Exclude<WorkLevel, 'none' | 'below' | 'min'>
  current: number
  best: number
}
