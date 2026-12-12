import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkEntryStore } from '@/entities/WorkEntry'
import { addDays, mondayOf, todayISO } from '@/shared/lib/date'
import { useWorkWeekStore } from './store'

vi.mock('@/shared/supabase', () => ({ supabase: {} }))

const TODAY = todayISO()
const MONDAY = mondayOf(TODAY)
const PREV_MONDAY = addDays(MONDAY, -7)

describe('Неделя: сравнение с прошлой', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('берёт из прошлой недели только тот же отрезок, что прошёл в текущей', () => {
    useWorkEntryStore().items = [
      { id: 'a', date: PREV_MONDAY, projectId: null, minutes: 60, note: null },
      { id: 'b', date: addDays(PREV_MONDAY, 6), projectId: null, minutes: 600, note: null },
      { id: 'c', date: MONDAY, projectId: null, minutes: 300, note: null },
    ]
    const week = useWorkWeekStore()
    const isSunday = week.daysSoFar === 7

    // Воскресенье прошлой недели считается, только когда и текущая дошла до воскресенья.
    expect(week.previousTotal).toBe(isSunday ? 660 : 60)
    expect(week.deltaText).toContain('к прошлой')
    // Если неделя не закончилась, подпись говорит, какие дни сравниваются.
    expect(week.deltaText.includes('(Пн–')).toBe(!isSunday)
  })

  it('ничего не пишет, если на прошлой неделе пусто', () => {
    useWorkEntryStore().items = [{ id: 'c', date: MONDAY, projectId: null, minutes: 300, note: null }]
    expect(useWorkWeekStore().deltaText).toBe('')
  })
})
