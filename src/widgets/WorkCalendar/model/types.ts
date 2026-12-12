import type { WorkLevel } from '@/shared/types/work'

/** Клетка календаря месяца. */
export interface WorkCalendarCell {
  date: string
  day: number
  /** День этого месяца (а не хвост соседнего). */
  inMonth: boolean
  minutes: number
  level: WorkLevel
  isToday: boolean
  isFuture: boolean
}

/** Запись выбранного дня — с названием и цветом проекта. */
export interface WorkCalendarEntry {
  id: string
  projectName: string
  colorToken: string
  minutes: number
  note: string | null
  pending: boolean
}
