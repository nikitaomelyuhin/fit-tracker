import { describe, expect, it } from 'vitest'
import { neighbour, periodOf, periodsFor } from './periods'

const START = '2026-08-29'
const TODAY = '2026-12-24'

describe('периоды перемотки', () => {
  it('недели покрывают всю историю без дыр и не выходят за края', () => {
    const weeks = periodsFor('week', TODAY, START, TODAY)
    expect(weeks[0]).toMatchObject({ from: START, to: '2026-08-30' })
    expect(weeks[weeks.length - 1]).toMatchObject({ from: '2026-12-21', to: TODAY })
    expect(weeks).toHaveLength(18)
  })

  it('месяцы и дни', () => {
    expect(periodsFor('month', TODAY, START, TODAY).map((p) => p.to)).toEqual(['2026-08-31', '2026-09-30', '2026-10-31', '2026-11-30', TODAY])
    const days = periodsFor('day', '2026-09-10', START, TODAY)
    expect(days).toHaveLength(30)
    expect(days[0].to).toBe('2026-09-01')
    expect(periodsFor('day', TODAY, START, TODAY)).toHaveLength(24)
  })

  it('соседние отрезки, на краях истории — стоп', () => {
    expect(neighbour('week', '2026-12-10', 1, START, TODAY)?.to).toBe('2026-12-20')
    expect(neighbour('month', '2026-12-10', -1, START, TODAY)?.to).toBe('2026-11-30')
    expect(neighbour('month', TODAY, 1, START, TODAY)).toBeNull()
    expect(neighbour('day', START, -1, START, TODAY)).toBeNull()
  })

  it('выбранная дата внутри недели попадает в её отрезок', () => {
    expect(periodOf('week', '2026-12-09', START, TODAY)).toMatchObject({ from: '2026-12-07', to: '2026-12-13', label: '7–13 дек' })
  })
})
