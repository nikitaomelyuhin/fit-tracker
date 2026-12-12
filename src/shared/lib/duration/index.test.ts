import { describe, expect, it } from 'vitest'
import { formatDuration, formatHours, parseDuration, splitDuration } from './index'

describe('длительность', () => {
  it('formatDuration пишет часы и минуты по-человечески', () => {
    expect(formatDuration(0)).toBe('0 мин')
    expect(formatDuration(45)).toBe('45 мин')
    expect(formatDuration(180)).toBe('3 ч')
    expect(formatDuration(150)).toBe('2 ч 30 мин')
  })

  it('formatHours — дробь с запятой', () => {
    expect(formatHours(150)).toBe('2,5')
    expect(formatHours(360)).toBe('6')
    expect(formatHours(100)).toBe('1,7')
  })

  it('parseDuration складывает часы и минуты, понимает дробные часы', () => {
    expect(parseDuration('2', '30')).toBe(150)
    expect(parseDuration('1,5', '')).toBe(90)
    expect(parseDuration('', '45')).toBe(45)
    expect(parseDuration('', '')).toBeNull()
    expect(parseDuration('-1', '')).toBeNull()
    expect(parseDuration('abc', '10')).toBeNull()
  })

  it('splitDuration — обратно в поля формы', () => {
    expect(splitDuration(90)).toEqual({ hours: '1', minutes: '30' })
    expect(splitDuration(120)).toEqual({ hours: '2', minutes: '' })
    expect(splitDuration(30)).toEqual({ hours: '', minutes: '30' })
  })
})
