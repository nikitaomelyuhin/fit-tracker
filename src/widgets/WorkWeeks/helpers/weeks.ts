import type { WorkEntry } from '@/entities/WorkEntry'
import { mondayOf } from '@/shared/lib/date'
import { formatHours } from '@/shared/lib/duration'
import type { WorkWeekBucket, WorkWeekDelta } from '../model/types'

/** Разница меньше получаса — недели считаем равными. */
const FLAT_MINUTES = 30

/** Записи по неделям пн → вс; ключ — понедельник. */
export function groupByWeek(entries: WorkEntry[]): Map<string, WorkWeekBucket> {
  const weeks = new Map<string, WorkWeekBucket>()
  for (const entry of entries) {
    const monday = mondayOf(entry.date)
    const bucket = weeks.get(monday) ?? { totalMinutes: 0, byProject: new Map<string | null, number>() }
    bucket.totalMinutes += entry.minutes
    bucket.byProject.set(entry.projectId, (bucket.byProject.get(entry.projectId) ?? 0) + entry.minutes)
    weeks.set(monday, bucket)
  }
  return weeks
}

/** Изменение к прошлой неделе: «+3 ч», «−2,5 ч» или «как прошлая». */
export function weekDelta(current: number, previous: number): WorkWeekDelta {
  const minutes = current - previous
  if (Math.abs(minutes) < FLAT_MINUTES) return { minutes, text: 'как прошлая', tone: 'flat' }
  return {
    minutes,
    text: `${minutes > 0 ? '+' : '−'}${formatHours(Math.abs(minutes))} ч`,
    tone: minutes > 0 ? 'up' : 'down',
  }
}
