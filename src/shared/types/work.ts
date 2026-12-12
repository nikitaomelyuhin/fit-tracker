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
