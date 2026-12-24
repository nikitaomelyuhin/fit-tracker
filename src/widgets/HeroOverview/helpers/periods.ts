import { addDays, addMonths, formatHuman, formatMonthTitle, formatWeekRange, mondayOf, monthOf, weekdayShort } from '@/shared/lib/date'
import type { HeroPeriod, HeroStep } from '../model/types'

/** Отрезок с этой датой, обрезанный по краям истории. */
export function periodOf(step: HeroStep, date: string, start: string, today: string): HeroPeriod {
  const clip = (from: string, to: string, label: string): HeroPeriod => ({
    from: from < start ? start : from,
    to: to > today ? today : to,
    label,
  })
  if (step === 'day') return clip(date, date, `${weekdayShort(date)}, ${formatHuman(date)}`)
  if (step === 'week') {
    const monday = mondayOf(date)
    return clip(monday, addDays(monday, 6), formatWeekRange(monday, today))
  }
  const month = monthOf(date)
  return clip(`${month}-01`, addDays(`${addMonths(month, 1)}-01`, -1), formatMonthTitle(month))
}

/**
 * Лента отрезков для тапа. Недели и месяцы — вся история; дни — месяц вокруг
 * выбранной даты, иначе за год набралось бы 365 кнопок.
 */
export function periodsFor(step: HeroStep, date: string, start: string, today: string): HeroPeriod[] {
  const bounds = step === 'day' ? periodOf('month', date, start, today) : { from: start, to: today }
  const periods: HeroPeriod[] = []
  for (let cursor = bounds.from; cursor <= bounds.to; ) {
    const period = periodOf(step, cursor, start, today)
    periods.push(period)
    cursor = addDays(period.to, 1)
  }
  return periods
}

/** Соседний отрезок: −1 — раньше, 1 — позже; null — дальше истории нет. */
export function neighbour(step: HeroStep, date: string, direction: -1 | 1, start: string, today: string): HeroPeriod | null {
  const current = periodOf(step, date, start, today)
  const next = direction < 0 ? addDays(current.from, -1) : addDays(current.to, 1)
  return next < start || next > today ? null : periodOf(step, next, start, today)
}
