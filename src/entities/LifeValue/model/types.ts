import type { LifeAutoSource } from '@/shared/types/life'

/** Введённое значение пункта «Жизни»: число шкалы, процент 0–100 или 1/0 для этапа. */
export interface LifeValue {
  key: string
  value: number
}

/** Строка из таблицы Supabase life_values (snake_case). */
export interface LifeValueRow {
  key: string
  value: number | string
}

/** Прошлое изменение: с этой даты действовало value (null — значение убрали). */
export interface LifeValueHistoryItem {
  key: string
  value: number | null
  date: string // YYYY-MM-DD
}

/** Строка из таблицы Supabase life_value_history. */
export interface LifeValueHistoryRow {
  key: string
  value: number | string | null
  changed_at: string
}

/** Изменение при сохранении: null — убрать значение (пункт снова «не задан»). */
export interface LifeValueChange {
  key: string
  value: number | null
}

/** Значения, подтянутые из других разделов (вес, жим, тренировки). */
export type LifeAutoValues = Record<LifeAutoSource, number | null>

/** Откуда брать значения при расчёте процентов — из базы или из черновика формы. */
export interface LifeValueReader {
  /** Введённое число по ключу пункта; null — не задано. */
  number: (key: string) => number | null
  /** Пройден ли этап. */
  stageDone: (itemKey: string, stageKey: string, initiallyDone?: boolean) => boolean
  auto: (source: LifeAutoSource) => number | null
}
