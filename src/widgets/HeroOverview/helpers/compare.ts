import { addDays } from '@/shared/lib/date'
import type { HeroCompare } from '../model/types'

const COMPARES: { value: HeroCompare; label: string; days?: number }[] = [
  { value: 'week', label: 'Неделя', days: 7 },
  { value: 'month', label: 'Месяц', days: 30 },
  { value: 'quarter', label: '3 месяца', days: 91 },
  { value: 'halfYear', label: 'Полгода', days: 182 },
  { value: 'year', label: 'Год', days: 365 },
  { value: 'start', label: 'С начала' },
  { value: 'custom', label: 'Своя дата' },
]

export const isHeroCompare = (value: unknown): value is HeroCompare => COMPARES.some((item) => item.value === value)

/** Дата сравнения: раньше начала истории не уходит. */
export function compareDate(compare: HeroCompare, date: string, custom: string | null, start: string): string {
  if (compare === 'custom') return custom ?? start
  const days = COMPARES.find((item) => item.value === compare)?.days
  if (days == null) return start
  const from = addDays(date, -days)
  return from < start ? start : from
}

/** Отрезки длиннее всей истории не предлагаем: они совпали бы с «С начала». Выбранный остаётся всегда. */
export function compareOptions(historyDays: number, selected: HeroCompare): { value: HeroCompare; label: string }[] {
  return COMPARES.filter(({ value, days }) => days == null || days <= historyDays || value === selected).map(({ value, label }) => ({ value, label }))
}
