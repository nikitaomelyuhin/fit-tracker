/** Шаг перемотки. */
export type HeroStep = 'day' | 'week' | 'month'

/** Как показывать медведя: каким был в тот день или только фигуру. */
export type HeroView = 'day' | 'body'

/** С чем сравниваем: столько дней назад, с самого начала или со своей датой. */
export type HeroCompare = 'week' | 'month' | 'quarter' | 'halfYear' | 'year' | 'start' | 'custom'

/** Отрезок на ленте. to не позже сегодняшнего дня — на эту дату и показывается медведь. */
export interface HeroPeriod {
  from: string
  to: string
  label: string
}

/** Строка сравнения двух дат. */
export interface HeroStatRow {
  key: string
  label: string
  value: string
  /** Сдвиг к дате сравнения; null — сравнить не с чем. */
  delta: string | null
  tone: 'good' | 'bad' | 'neutral'
}
