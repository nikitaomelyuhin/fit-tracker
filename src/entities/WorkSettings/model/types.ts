import type { WorkLevel } from '@/shared/types/work'

/** Строка из таблицы Supabase work_settings (snake_case). */
export interface WorkSettingsRow {
  min_minutes: number
  good_minutes: number
  great_minutes: number
  top_minutes: number
}

/** Следующая ступень шкалы и сколько до неё осталось. */
export interface NextWorkLevel {
  level: Exclude<WorkLevel, 'none' | 'below'>
  minutesLeft: number
}
