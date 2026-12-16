import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { addDays, todayISO } from '@/shared/lib/date'
import { useWorkSettingsStore } from '@/entities/WorkSettings'
import { useWorkEntryStore } from './store'
import type { WorkEntry } from './types'

// Тестируем расчёты и очередь, а не сеть: клиент Supabase не нужен.
vi.mock('@/shared/supabase', () => ({ supabase: {} }))

const TODAY = todayISO()

function entry(daysAgo: number, minutes: number, projectId: string | null = null): WorkEntry {
  const date = addDays(TODAY, -daysAgo)
  return { id: `${date}-${minutes}-${projectId}`, date, projectId, minutes, note: null }
}

describe('WorkEntry: суммы, стрик и цели', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('несколько записей за день складываются в одну сумму', () => {
    const store = useWorkEntryStore()
    store.items = [entry(0, 90, 'a'), entry(0, 45, 'b'), entry(1, 30, 'a')]
    expect(store.minutesOn(TODAY)).toBe(135)
    expect(store.daysDesc.map((day) => day.minutes)).toEqual([135, 30])
  })

  it('стрик по любому вводу: пока за сегодня пусто — держится и просит записать', () => {
    const store = useWorkEntryStore()
    store.items = [entry(3, 60), entry(2, 15), entry(1, 400)]
    expect(store.currentStreak).toBe(3)
    expect(store.streakNeedsToday).toBe(true)

    store.items.push(entry(0, 20))
    expect(store.currentStreak).toBe(4)
    expect(store.streakNeedsToday).toBe(false)
  })

  it('стрик на уровень: считаются только дни не ниже порога, сегодня до порога серию не рвёт', () => {
    const store = useWorkEntryStore()
    // 5 дней подряд с записями: 4 ч, 1 ч, 4 ч, 5 ч, сегодня пока 30 мин.
    store.items = [entry(4, 240), entry(3, 60), entry(2, 240), entry(1, 300), entry(0, 30)]
    expect(store.currentStreak).toBe(5)
    expect(store.streakAtLeast(240)).toEqual({ current: 2, best: 2 })
    expect(store.streakAtLeast(300)).toEqual({ current: 1, best: 1 })
    expect(store.streakAtLeast(360)).toEqual({ current: 0, best: 0 })

    // Несколько записей за день складываются до порога.
    store.items.push(entry(0, 210))
    expect(store.streakAtLeast(240)).toEqual({ current: 3, best: 3 })
  })

  it('рекорд стрика переживает разрыв', () => {
    const store = useWorkEntryStore()
    store.items = [entry(10, 60), entry(9, 60), entry(8, 60), entry(1, 60)]
    expect(store.currentStreak).toBe(1)
    expect(store.bestStreak).toBe(3)
  })

  it('сводка периода считает дни с минимумом по шкале из настроек', () => {
    const store = useWorkEntryStore()
    store.items = [entry(2, 50), entry(1, 90), entry(0, 400)]
    const from = addDays(TODAY, -2)
    expect(store.summarize(from, TODAY).daysAtMin).toBe(2)

    // Подняли минимум до 2 ч — тот же период выглядит строже.
    useWorkSettingsStore().thresholds = { min: 120, good: 180, great: 300, top: 420 }
    expect(store.summarize(from, TODAY).daysAtMin).toBe(1)
  })

  it('часы по проектам за период — от большего к меньшему, «без проекта» отдельно', () => {
    const store = useWorkEntryStore()
    store.items = [entry(0, 60, 'a'), entry(1, 120, 'b'), entry(2, 30, null), entry(30, 600, 'a')]
    expect(store.projectTotals(addDays(TODAY, -7), TODAY)).toEqual([
      { projectId: 'b', minutes: 120 },
      { projectId: 'a', minutes: 60 },
      { projectId: null, minutes: 30 },
    ])
  })
})

describe('WorkEntry: без сети', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
    vi.stubGlobal('navigator', { onLine: false })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('запись без сети сразу видна, ждёт отправки, и её можно удалить', async () => {
    const store = useWorkEntryStore()
    const ok = await store.add({ date: TODAY, projectId: 'a', minutes: 75, note: null })
    expect(ok).toBe(true)
    expect(store.minutesOn(TODAY)).toBe(75)
    expect(store.queue).toHaveLength(1)
    expect(store.isPendingEntry(store.items[0].id)).toBe(true)

    store.remove(store.items[0].id)
    expect(store.items).toHaveLength(0)
    expect(store.queue).toHaveLength(0)
  })
})
