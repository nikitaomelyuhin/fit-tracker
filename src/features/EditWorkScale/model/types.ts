import type { WorkLevel, WorkThresholds } from '@/shared/types/work'

/** Поле формы шкалы: какой порог и какой уровень он открывает. */
export interface WorkScaleField {
  key: keyof WorkThresholds
  level: Exclude<WorkLevel, 'none' | 'below'>
}

/** Пороги в форме — строками в часах, как их вводят («1,5»). */
export type WorkScaleForm = Record<keyof WorkThresholds, string>
