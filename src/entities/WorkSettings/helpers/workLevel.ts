import { MAX_DAY_MINUTES } from '@/shared/config/work'
import type { WorkLevel, WorkThresholds } from '@/shared/types/work'
import type { NextWorkLevel } from '../model/types'

/** Уровень дня по сумме минут: порог включительно — 60 мин при минимуме 60 уже «минимум». */
export function workLevel(minutes: number, thresholds: WorkThresholds): WorkLevel {
  if (minutes <= 0) return 'none'
  if (minutes >= thresholds.top) return 'top'
  if (minutes >= thresholds.great) return 'great'
  if (minutes >= thresholds.good) return 'good'
  if (minutes >= thresholds.min) return 'min'
  return 'below'
}

/** Ближайшая ещё не взятая ступень (для «до минимума — 20 мин»). Топ взят — null. */
export function nextWorkLevel(minutes: number, thresholds: WorkThresholds): NextWorkLevel | null {
  const steps: { level: NextWorkLevel['level']; at: number }[] = [
    { level: 'min', at: thresholds.min },
    { level: 'good', at: thresholds.good },
    { level: 'great', at: thresholds.great },
    { level: 'top', at: thresholds.top },
  ]
  const next = steps.find((step) => minutes < step.at)
  return next ? { level: next.level, minutesLeft: next.at - Math.max(0, minutes) } : null
}

/** Проверка шкалы: пороги положительные, строго растут и влезают в сутки. null — всё в порядке. */
export function validateThresholds(thresholds: WorkThresholds): string | null {
  const { min, good, great, top } = thresholds
  if ([min, good, great, top].some((value) => !Number.isFinite(value) || value <= 0)) {
    return 'Все пороги должны быть больше нуля'
  }
  if (!(min < good && good < great && great < top)) {
    return 'Каждый следующий порог должен быть больше предыдущего'
  }
  if (top > MAX_DAY_MINUTES) return 'Топ не может быть больше 24 часов'
  return null
}
