import { describe, expect, it } from 'vitest'
import { DEFAULT_WORK_THRESHOLDS } from '@/shared/config/work'
import { nextWorkLevel, validateThresholds, workLevel } from './workLevel'

const T = DEFAULT_WORK_THRESHOLDS // 60 / 120 / 240 / 360

describe('шкала дня', () => {
  it('раскладывает день по уровням, порог включительно', () => {
    expect(workLevel(0, T)).toBe('none')
    expect(workLevel(15, T)).toBe('below')
    expect(workLevel(59, T)).toBe('below')
    expect(workLevel(60, T)).toBe('min')
    expect(workLevel(119, T)).toBe('min')
    expect(workLevel(120, T)).toBe('good')
    expect(workLevel(240, T)).toBe('great')
    expect(workLevel(359, T)).toBe('great')
    expect(workLevel(360, T)).toBe('top')
    expect(workLevel(600, T)).toBe('top')
  })

  it('слушается своих порогов, а не стандартных', () => {
    const strict = { min: 120, good: 240, great: 360, top: 480 }
    expect(workLevel(90, strict)).toBe('below')
    expect(workLevel(400, strict)).toBe('great')
  })

  it('подсказывает ближайшую ступень и сколько до неё', () => {
    expect(nextWorkLevel(0, T)).toEqual({ level: 'min', minutesLeft: 60 })
    expect(nextWorkLevel(40, T)).toEqual({ level: 'min', minutesLeft: 20 })
    expect(nextWorkLevel(60, T)).toEqual({ level: 'good', minutesLeft: 60 })
    expect(nextWorkLevel(300, T)).toEqual({ level: 'top', minutesLeft: 60 })
    expect(nextWorkLevel(360, T)).toBeNull()
  })

  it('проверяет, что пороги растут и влезают в сутки', () => {
    expect(validateThresholds(T)).toBeNull()
    expect(validateThresholds({ min: 60, good: 60, great: 240, top: 360 })).not.toBeNull()
    expect(validateThresholds({ min: 0, good: 120, great: 240, top: 360 })).not.toBeNull()
    expect(validateThresholds({ min: 60, good: 120, great: 240, top: 1500 })).not.toBeNull()
    expect(validateThresholds({ min: Number.NaN, good: 120, great: 240, top: 360 })).not.toBeNull()
  })
})
