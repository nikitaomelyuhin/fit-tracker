import type { WorkLevel } from '@/shared/types/work'

/** Период графика по дням. */
export type WorkChartRange = '30' | '90'

/** Столбик графика: день, минуты, уровень. */
export interface WorkDailyRow {
  date: string
  minutes: number
  level: WorkLevel
}
