import { describe, expect, it } from 'vitest'
import { benchOneRepMax, gymWeeksShare } from './autoValues'

describe('benchOneRepMax', () => {
  it('лучший подход «Жима лёжа» за 90 дней, по Эпли, вниз до 2,5 кг', () => {
    const sets = [
      { date: '2026-12-06', exercise: 'Жим лёжа', weight: 107.5, reps: 7 },
      { date: '2026-12-09', exercise: 'Многоповторный жим', weight: 100, reps: 12 },
      { date: '2026-12-13', exercise: 'Жим лёжа', weight: 107.5, reps: 6 },
    ]
    // 107,5 × (1 + 7/30) = 132,58 → 132,5
    expect(benchOneRepMax(sets, '2026-12-14')).toBe(132.5)
  })

  it('многоповторные подходы и старые записи не берёт', () => {
    const sets = [
      { date: '2026-12-10', exercise: 'Жим лёжа', weight: 85, reps: 15 },
      { date: '2026-08-01', exercise: 'Жим лёжа', weight: 110, reps: 5 },
    ]
    expect(benchOneRepMax(sets, '2026-12-14')).toBeNull()
  })
})

describe('gymWeeksShare', () => {
  it('доля полных недель с двумя тренировками и больше, текущая неделя не считается', () => {
    // 14.12.2026 — понедельник. Неделя 7–13.12: две тренировки, 30.11–6.12: одна.
    const dates = ['2026-12-09', '2026-12-13', '2026-12-13', '2026-12-06', '2026-12-14', '2026-12-15']
    expect(gymWeeksShare(dates, '2026-12-15')).toBe(Math.round((1 / 13) * 100))
  })
})
