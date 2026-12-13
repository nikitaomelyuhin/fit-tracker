import { describe, expect, it } from 'vitest'
import { addDays, addMonths, datesInRange, daysBetween, formatWeekRange, mondayOf, weekStartFor } from './index'

describe('даты', () => {
  it('неделя начинается со среды', () => {
    expect(weekStartFor('2026-10-21')).toBe('2026-10-21') // среда
    expect(weekStartFor('2026-10-22')).toBe('2026-10-21') // четверг
    expect(weekStartFor('2026-10-20')).toBe('2026-10-14') // вторник — ещё прошлая неделя
  })

  it('addDays переходит через год', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('daysBetween', () => {
    expect(daysBetween('2026-09-01', '2026-09-15')).toBe(14)
    expect(daysBetween('2026-09-15', '2026-09-01')).toBe(-14)
  })

  it('рабочая неделя начинается с понедельника', () => {
    expect(mondayOf('2026-12-07')).toBe('2026-12-07') // понедельник
    expect(mondayOf('2026-12-12')).toBe('2026-12-07') // суббота
    expect(mondayOf('2026-12-13')).toBe('2026-12-07') // воскресенье — ещё та же неделя
  })

  it('datesInRange включает оба края', () => {
    expect(datesInRange('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])
    expect(datesInRange('2026-12-02', '2026-12-01')).toEqual([])
  })

  it('addMonths переходит через год', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2026-01', -1)).toBe('2025-12')
  })

  it('подпись недели: один месяц, стык месяцев, прошлый год', () => {
    expect(formatWeekRange('2026-12-07', '2026-12-13')).toBe('7–13 дек')
    expect(formatWeekRange('2026-11-30', '2026-12-13')).toBe('30 ноя – 6 дек')
    expect(formatWeekRange('2025-12-22', '2026-12-13')).toBe('22–28 дек 2025')
    // Неделя на стыке лет считается по воскресенью.
    expect(formatWeekRange('2026-12-28', '2027-01-02')).toBe('28 дек – 3 янв')
  })
})
