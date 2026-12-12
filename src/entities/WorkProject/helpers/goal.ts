import { MAX_PROJECT_GOAL_HOURS } from '@/shared/config/work'
import { parseDuration } from '@/shared/lib/duration'
import type { ParsedProjectGoal, WorkGoalProgress } from '../model/types'

/** Прогресс к цели «N часов всего»; без цели — null. */
export function goalProgress(doneMinutes: number, goalMinutes: number | null): WorkGoalProgress | null {
  if (!goalMinutes || goalMinutes <= 0) return null
  const done = Math.max(0, doneMinutes)
  return {
    goalMinutes,
    doneMinutes: done,
    remainingMinutes: Math.max(0, goalMinutes - done),
    overMinutes: Math.max(0, done - goalMinutes),
    percent: Math.min(100, (done / goalMinutes) * 100),
    reached: done >= goalMinutes,
  }
}

/**
 * Сколько дней до цели, если работать в том же темпе, что последние paceDays дней.
 * Цель выполнена — 0; за эти дни по проекту ничего не было — null (прогноза нет).
 */
export function goalForecastDays(remainingMinutes: number, recentMinutes: number, paceDays: number): number | null {
  if (remainingMinutes <= 0) return 0
  if (recentMinutes <= 0 || paceDays <= 0) return null
  return Math.ceil(remainingMinutes / (recentMinutes / paceDays))
}

/** Поле «Цель, ч»: пусто — без цели; часы можно дробью («12,5»). */
export function parseProjectGoal(input: string): ParsedProjectGoal {
  if (input.trim() === '') return { goalMinutes: null, error: null }
  const minutes = parseDuration(input, '')
  if (minutes == null || minutes <= 0) return { goalMinutes: null, error: 'Цель — число часов больше нуля' }
  if (minutes > MAX_PROJECT_GOAL_HOURS * 60) {
    return { goalMinutes: null, error: `Цель — не больше ${MAX_PROJECT_GOAL_HOURS.toLocaleString('ru-RU')} ч` }
  }
  return { goalMinutes: minutes, error: null }
}
