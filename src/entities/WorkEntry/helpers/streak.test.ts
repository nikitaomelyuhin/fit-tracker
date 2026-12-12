import { describe, expect, it } from 'vitest'
import { bestWorkStreak, currentWorkStreak } from './streak'

const TODAY = '2026-12-12'

describe('стрик рабочих дней', () => {
  it('считает дни подряд, включая сегодня', () => {
    expect(currentWorkStreak(['2026-12-10', '2026-12-11', '2026-12-12'], TODAY)).toBe(3)
  })

  it('сегодня ещё пусто — стрик не сгорает, считается по вчера', () => {
    expect(currentWorkStreak(['2026-12-09', '2026-12-10', '2026-12-11'], TODAY)).toBe(3)
  })

  it('пропущенный вчерашний день обнуляет стрик', () => {
    expect(currentWorkStreak(['2026-12-09', '2026-12-10'], TODAY)).toBe(0)
  })

  it('пропуск в середине рвёт серию: считается только хвост', () => {
    expect(currentWorkStreak(['2026-12-01', '2026-12-02', '2026-12-04', '2026-12-11', '2026-12-12'], TODAY)).toBe(2)
  })

  it('стрик проходит через границу месяца и года', () => {
    expect(currentWorkStreak(['2026-12-30', '2026-12-31', '2027-01-01'], '2027-01-01')).toBe(3)
  })

  it('без записей — ноль', () => {
    expect(currentWorkStreak([], TODAY)).toBe(0)
    expect(bestWorkStreak([], TODAY)).toBe(0)
  })

  it('рекорд — самая длинная серия, а не последняя', () => {
    const dates = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-10', '2026-12-11', '2026-12-12']
    expect(bestWorkStreak(dates, TODAY)).toBe(4)
    expect(currentWorkStreak(dates, TODAY)).toBe(2)
  })

  it('повторы дат (несколько записей в день) и будущие даты не ломают счёт', () => {
    const dates = ['2026-12-11', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14']
    expect(currentWorkStreak(dates, TODAY)).toBe(2)
    expect(bestWorkStreak(dates, TODAY)).toBe(2)
  })
})
