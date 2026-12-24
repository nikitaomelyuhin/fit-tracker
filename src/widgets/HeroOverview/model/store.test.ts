import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWeightLogStore } from '@/entities/WeightLog'
import { useHeroOverviewStore } from './store'

vi.mock('@/shared/supabase', () => ({ supabase: {} }))
vi.mock('@/shared/lib/today', () => ({ today: { value: '2026-12-24' } }))

describe('heroOverview', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    useWeightLogStore().items = [
      { id: '1', date: '2026-08-30', weight: 107, bodyFat: null, note: null },
      { id: '2', date: '2026-12-23', weight: 96.2, bodyFat: null, note: null },
    ]
  })

  it('открывается на сегодня, сравнивает с датой месяц назад', () => {
    const store = useHeroOverviewStore()
    expect([store.date, store.otherDate]).toEqual(['2026-12-24', '2026-11-24'])
    expect(store.rows[0]).toMatchObject({ value: '96,2 кг', delta: '−10,8', tone: 'good' })
    store.pick('2026-10-18')
    expect(store.otherDate).toBe('2026-09-18')
  })

  it('кнопка возвращает туда и обратно', () => {
    const store = useHeroOverviewStore()
    store.swap()
    expect([store.date, store.otherDate]).toEqual(['2026-11-24', '2026-12-24'])
    store.swap()
    expect([store.date, store.otherDate]).toEqual(['2026-12-24', '2026-11-24'])
    expect(store.picked).toBeNull()
  })

  it('смена пресета возвращает на исходную дату', () => {
    const store = useHeroOverviewStore()
    store.swap()
    store.setCompare('start')
    expect([store.date, store.otherDate]).toEqual(['2026-12-24', '2026-08-30'])
  })

  it('своя дата не выходит за края истории', () => {
    const store = useHeroOverviewStore()
    store.setCompare('custom')
    expect(store.otherDate).toBe('2026-11-24')
    store.setCustomDate('2026-01-01')
    expect(store.otherDate).toBe('2026-08-30')
    store.scrubTo(50)
    expect([store.date, store.otherDate]).toEqual(['2026-10-19', '2026-08-30'])
  })
})
