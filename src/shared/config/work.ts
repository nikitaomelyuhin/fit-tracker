import type { WorkLevel, WorkThresholds } from '@/shared/types/work'

/** Шкала дня по умолчанию (минуты): минимум 1 ч, хорошо 2 ч, отлично 4 ч, топ 6+ ч. */
export const DEFAULT_WORK_THRESHOLDS: WorkThresholds = { min: 60, good: 120, great: 240, top: 360 }

/** Больше суток в один день не запишешь. */
export const MAX_DAY_MINUTES = 24 * 60

/** Уровни снизу вверх — для легенды и порядка. */
export const WORK_LEVELS: Exclude<WorkLevel, 'none'>[] = ['below', 'min', 'good', 'great', 'top']

/**
 * Подпись и цвет уровня. Цвета — одна синяя шкала от тёмного к светлому
 * (--level-*, проверены на контраст с тёмным фоном): чем светлее, тем продуктивнее день.
 */
export const WORK_LEVEL_META: Record<WorkLevel, { label: string; token: string }> = {
  none: { label: 'Нет записей', token: '--level-none' },
  below: { label: 'Ниже минимума', token: '--level-below' },
  min: { label: 'Минимум', token: '--level-min' },
  good: { label: 'Хорошо', token: '--level-good' },
  great: { label: 'Отлично', token: '--level-great' },
  top: { label: 'Топ', token: '--level-top' },
}

/** Сколько цветов в палитре проектов (--project-1…8). Девятый проект рисуется серым. */
export const WORK_PROJECT_COLOR_COUNT = 8

/** Токен цвета проекта по номеру; null — «без цвета» (серый). */
export function projectColorToken(color: number | null): string {
  return color == null ? '--project-none' : `--project-${color + 1}`
}

/** Быстрые варианты длительности в форме записи (минуты). */
export const WORK_DURATION_PRESETS = [30, 60, 90, 120, 180, 240]
