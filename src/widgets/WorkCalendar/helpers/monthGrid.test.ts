import { describe, expect, it } from 'vitest'
import { monthGridDates } from './monthGrid'

describe('сетка календаря месяца', () => {
  it('начинается с понедельника и кончается воскресеньем, целыми неделями', () => {
    const dates = monthGridDates('2026-12') // 1 декабря — вторник, 31-е — четверг
    expect(dates[0]).toBe('2026-11-30')
    expect(dates[dates.length - 1]).toBe('2027-01-03')
    expect(dates.length % 7).toBe(0)
  })

  it('февраль, который сам начинается с понедельника', () => {
    const dates = monthGridDates('2027-02') // 1 февраля 2027 — понедельник, 28 дней
    expect(dates[0]).toBe('2027-02-01')
    expect(dates).toHaveLength(28)
  })

  it('31-дневный месяц, растянутый на 6 недель', () => {
    const dates = monthGridDates('2026-08') // 1 августа — суббота
    expect(dates[0]).toBe('2026-07-27')
    expect(dates).toHaveLength(42)
  })
})
