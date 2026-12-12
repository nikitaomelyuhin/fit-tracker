import { addDays, addMonths, datesInRange, mondayOf } from '@/shared/lib/date'

/**
 * Даты сетки календаря на месяц (YYYY-MM): целые недели с понедельника, так что
 * по краям попадают хвосты соседних месяцев. Всегда кратно 7.
 */
export function monthGridDates(month: string): string[] {
  const first = `${month}-01`
  const last = addDays(`${addMonths(month, 1)}-01`, -1)
  return datesInRange(mondayOf(first), addDays(mondayOf(last), 6))
}
