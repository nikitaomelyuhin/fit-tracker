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

  it('открывается на сегодня, сравнивает с началом', () => {
    const store = useHeroOverviewStore()
    expect([store.date, store.otherDate]).toEqual(['2026-12-24', '2026-08-30'])
    expect(store.rows[0]).toMatchObject({ value: '96,2 кг', delta: '−10,8', tone: 'good' })
  })

  it('кнопка возвращает туда и обратно', () => {
    const store = useHeroOverviewStore()
    store.pick('2026-10-18')
    expect([store.date, store.otherDate]).toEqual(['2026-10-18', '2026-12-24'])
    store.swap()
    expect([store.date, store.otherDate]).toEqual(['2026-12-24', '2026-10-18'])
    expect(store.picked).toBeNull()
    store.swap()
    expect(store.date).toBe('2026-10-18')
  })

  it('пока тянут ползунок, сравнение — с датой, откуда начали', () => {
    const store = useHeroOverviewStore()
    store.scrubTo(50)
    store.scrubTo(10)
    expect([store.date, store.otherDate]).toEqual(['2026-09-09', '2026-12-24'])
    store.endScrub()
    store.scrubTo(20)
    expect(store.otherDate).toBe('2026-09-09')
  })
})
