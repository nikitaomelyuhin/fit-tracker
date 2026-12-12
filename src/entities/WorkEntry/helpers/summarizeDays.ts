import { workLevel } from '@/entities/WorkSettings'
import type { WorkThresholds } from '@/shared/types/work'
import type { WorkRangeSummary } from '../model/types'

/**
 * Сводка по набору дней. Пропущенный день — это ноль часов, а не «нет данных»:
 * не работал — значит не работал, и среднее это честно показывает. Сегодняшний
 * день в среднее идёт, только когда за него уже что-то записано — иначе с утра
 * среднее занижалось бы пустым, ещё не начатым днём. Будущие дни не учитываются.
 */
export function summarizeDays(
  minutesByDate: Record<string, number>,
  dates: string[],
  thresholds: WorkThresholds,
  today: string,
): WorkRangeSummary {
  let totalMinutes = 0
  let activeDays = 0
  let daysAtMin = 0
  let topDays = 0
  let countedDays = 0

  for (const date of dates) {
    if (date > today) continue
    const minutes = minutesByDate[date] ?? 0
    if (date < today || minutes > 0) countedDays++
    if (minutes <= 0) continue
    totalMinutes += minutes
    activeDays++
    const level = workLevel(minutes, thresholds)
    if (level !== 'below') daysAtMin++
    if (level === 'top') topDays++
  }

  return {
    totalMinutes,
    activeDays,
    daysAtMin,
    topDays,
    countedDays,
    averageMinutes: countedDays ? Math.round(totalMinutes / countedDays) : 0,
  }
}
