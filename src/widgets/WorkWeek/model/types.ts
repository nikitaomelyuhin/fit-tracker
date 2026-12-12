import type { WorkLevel } from '@/shared/types/work'

/** День в полоске недели. */
export interface WorkWeekDay {
  date: string
  weekday: string
  minutes: number
  level: WorkLevel
  isToday: boolean
  isFuture: boolean
}
