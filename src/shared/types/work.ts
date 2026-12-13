/**
 * Уровень рабочего дня по шкале: none — не записано ничего, below — меньше минимума,
 * дальше по возрастанию до top («топ продуктивности»).
 */
export type WorkLevel = 'none' | 'below' | 'min' | 'good' | 'great' | 'top'

/** Пороги шкалы дня в минутах, строго по возрастанию: min < good < great < top. */
export interface WorkThresholds {
  min: number
  good: number
  great: number
  top: number
}

/** День в полоске недели: часы и уровень по шкале. */
export interface WorkStripDay {
  date: string
  /** «Пн». */
  weekday: string
  minutes: number
  level: WorkLevel
  isToday: boolean
  isFuture: boolean
}
