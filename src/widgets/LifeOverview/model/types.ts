import type { LifeAspectKey } from '@/shared/types/life'

/** Строка пункта в карточке аспекта. */
export interface LifeItemRow {
  key: string
  title: string
  /** Текущее состояние словами: «96,3 кг», «2 из 6», «Lexus RX». */
  valueText: string
  /** Следующая цель шкалы: «дальше 10 тыс.»; null — нет или пройдено. */
  nextText: string | null
  /** Вклад в аспект (процентные пункты) и максимум вклада — вес пункта; у справочной цифры null. */
  contribution: number | null
  weight: number | null
}

export interface LifeAspectSummary {
  key: LifeAspectKey
  title: string
  vision: string
  percent: number
  rows: LifeItemRow[]
}
