import { addDays, daysBetween } from '@/shared/lib/date'

/**
 * Стрик держится любым днём, где записано больше нуля. Сегодняшний день ещё не
 * закончен: пока за сегодня пусто, стрик считается по вчера включительно и не
 * обнуляется с утра. Даты из будущего не учитываются.
 */
export function currentWorkStreak(activeDates: Iterable<string>, today: string): number {
  const active = new Set(activeDates)
  let day = active.has(today) ? today : addDays(today, -1)
  let streak = 0
  while (active.has(day)) {
    streak++
    day = addDays(day, -1)
  }
  return streak
}

/** Самая длинная серия дней подряд с записями (до сегодня включительно). */
export function bestWorkStreak(activeDates: Iterable<string>, today: string): number {
  const dates = [...new Set(activeDates)].filter((date) => date <= today).sort()
  let best = 0
  let run = 0
  let previous: string | null = null
  for (const date of dates) {
    run = previous != null && daysBetween(previous, date) === 1 ? run + 1 : 1
    best = Math.max(best, run)
    previous = date
  }
  return best
}
