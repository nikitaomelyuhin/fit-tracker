import { addDays, mondayOf } from '@/shared/lib/date'

/** Упражнение, по которому считается расчётный максимум жима. */
export const BENCH_EXERCISE = 'Жим лёжа'
/** За сколько дней берём лучший подход — старая сила не должна держать процент вечно. */
export const BENCH_WINDOW_DAYS = 90
/** Подходы длиннее не берём: на многоповторке формула завышает максимум. */
export const BENCH_MAX_REPS = 10
/** Сколько последних полных недель смотрим для режима зала. */
export const GYM_WINDOW_WEEKS = 13
/** Сколько тренировок в неделю — «режим выполнен». */
export const GYM_SESSIONS_PER_WEEK = 2

interface WorkoutSet {
  date: string
  exercise: string
  weight: number | null
  reps: number | null
}

/**
 * Расчётный разовый максимум (формула Эпли: вес × (1 + повторы / 30)), лучший
 * за окно, округлён вниз до 2,5 кг — шаг блинов. null — подходящих подходов нет.
 */
export function benchOneRepMax(sets: WorkoutSet[], today: string): number | null {
  const from = addDays(today, -BENCH_WINDOW_DAYS)
  let best: number | null = null
  for (const set of sets) {
    if (set.exercise !== BENCH_EXERCISE || set.date < from || set.date > today) continue
    if (!set.weight || !set.reps || set.reps < 1 || set.reps > BENCH_MAX_REPS) continue
    const estimate = set.weight * (1 + set.reps / 30)
    if (best == null || estimate > best) best = estimate
  }
  return best == null ? null : Math.floor(best / 2.5) * 2.5
}

/**
 * Доля недель (0–100), где было не меньше GYM_SESSIONS_PER_WEEK тренировочных дней —
 * за GYM_WINDOW_WEEKS последних полных недель (текущая неделя ещё идёт, её не считаем).
 */
export function gymWeeksShare(workoutDates: string[], today: string): number {
  const currentMonday = mondayOf(today)
  const firstMonday = addDays(currentMonday, -7 * GYM_WINDOW_WEEKS)
  const daysByWeek = new Map<string, Set<string>>()
  for (const date of workoutDates) {
    if (date < firstMonday || date >= currentMonday) continue
    const monday = mondayOf(date)
    const days = daysByWeek.get(monday) ?? new Set<string>()
    days.add(date)
    daysByWeek.set(monday, days)
  }
  const goodWeeks = [...daysByWeek.values()].filter((days) => days.size >= GYM_SESSIONS_PER_WEEK).length
  return Math.round((goodWeeks / GYM_WINDOW_WEEKS) * 100)
}
