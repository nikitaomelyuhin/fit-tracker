import { toNumber } from '@/shared/lib/number'

/** «2 ч 30 мин», «45 мин», «3 ч» — длительность для людей. */
export function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes))
  const hours = Math.floor(total / 60)
  const rest = total % 60
  if (hours === 0) return `${rest} мин`
  if (rest === 0) return `${hours} ч`
  return `${hours} ч ${rest} мин`
}

/** Часы дробью с запятой: 150 → «2,5». Для осей, средних и коротких сводок. */
export function formatHours(minutes: number): string {
  const hours = Math.round((minutes / 60) * 10) / 10
  return hours.toLocaleString('ru-RU', { maximumFractionDigits: 1 })
}

/**
 * Длительность из полей «часы» и «минуты» формы. Часы можно дробью («1,5»).
 * Пусто в обоих — null; отрицательное или нечисло — тоже null.
 */
export function parseDuration(hours: string, minutes: string): number | null {
  if (hours.trim() === '' && minutes.trim() === '') return null
  const h = hours.trim() === '' ? 0 : toNumber(hours)
  const m = minutes.trim() === '' ? 0 : toNumber(minutes)
  if (h == null || m == null || h < 0 || m < 0) return null
  return Math.round(h * 60 + m)
}

/** Разложить минуты обратно на поля формы: 90 → { hours: '1', minutes: '30' }. */
export function splitDuration(total: number): { hours: string; minutes: string } {
  const rounded = Math.max(0, Math.round(total))
  const hours = Math.floor(rounded / 60)
  const minutes = rounded % 60
  return { hours: hours ? String(hours) : '', minutes: minutes ? String(minutes) : '' }
}
