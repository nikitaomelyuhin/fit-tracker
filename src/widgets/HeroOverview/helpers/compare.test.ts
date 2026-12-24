import { describe, expect, it } from 'vitest'
import { compareDate, compareOptions } from './compare'

const START = '2026-08-29'

describe('дата сравнения', () => {
  it('отсчитывается от показанной даты и не уходит раньше истории', () => {
    expect(compareDate('month', '2026-12-24', null, START)).toBe('2026-11-24')
    expect(compareDate('month', '2026-09-05', null, START)).toBe(START)
    expect(compareDate('start', '2026-12-24', null, START)).toBe(START)
    expect(compareDate('custom', '2026-12-24', '2026-10-18', START)).toBe('2026-10-18')
  })
  it('отрезки длиннее истории скрыты, кроме выбранного', () => {
    expect(compareOptions(117, 'month').map((item) => item.value)).toEqual(['week', 'month', 'quarter', 'start', 'custom'])
    expect(compareOptions(3, 'month').map((item) => item.value)).toEqual(['month', 'start', 'custom'])
  })
})
