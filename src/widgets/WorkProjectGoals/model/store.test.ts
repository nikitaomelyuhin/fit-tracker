import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkEntryStore } from '@/entities/WorkEntry'
import { useWorkProjectStore } from '@/entities/WorkProject'
import { addDays, todayISO } from '@/shared/lib/date'
import { useWorkProjectGoalsStore } from './store'

vi.mock('@/shared/supabase', () => ({ supabase: {} }))

const TODAY = todayISO()

function project(id: string, goalHours: number | null, archived = false) {
  return { id, name: id, color: 0, archived, goalMinutes: goalHours == null ? null : goalHours * 60, stages: [] }
}

describe('Цели проектов', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('показывает только активные проекты с целью: невыполненные сверху, ближние к финишу первыми', () => {
    useWorkProjectStore().items = [
      project('done', 10),
      project('far', 100),
      project('near', 20),
      project('free', null),
      project('old', 5, true),
    ]
    useWorkEntryStore().items = [
      { id: 'a', date: TODAY, projectId: 'done', minutes: 12 * 60, note: null },
      { id: 'b', date: TODAY, projectId: 'far', minutes: 10 * 60, note: null },
      { id: 'c', date: TODAY, projectId: 'near', minutes: 15 * 60, note: null },
    ]
    const goals = useWorkProjectGoalsStore()
    expect(goals.rows.map((row) => row.id)).toEqual(['near', 'far', 'done'])
    expect(goals.hasGoals).toBe(true)
  })

  it('прогноз по темпу последних недель; старые часы в темп не входят', () => {
    useWorkProjectStore().items = [project('site', 40)]
    useWorkEntryStore().items = [
      // 26 ч давно — в сумму идут, в темп нет.
      { id: 'old', date: addDays(TODAY, -60), projectId: 'site', minutes: 26 * 60, note: null },
      { id: 'new', date: addDays(TODAY, -3), projectId: 'site', minutes: 7 * 60, note: null },
    ]
    // Сделано 33 ч, осталось 7 ч, темп 7 ч / 28 дней = 15 мин в день → 28 дней ≈ 4 недели.
    expect(useWorkProjectGoalsStore().rows[0].forecastLabel).toBe('≈ 4 недели в текущем темпе')
  })

  it('с уровнями остаток и прогноз — до конца текущего уровня', () => {
    const stages = [
      { name: 'Начало', minutes: 5 * 60 },
      { name: 'Средний', minutes: 9 * 60 },
      { name: 'Топ', minutes: 100 * 60 },
    ]
    useWorkProjectStore().items = [{ ...project('speech', 114), stages }]
    useWorkEntryStore().items = [{ id: 'a', date: TODAY, projectId: 'speech', minutes: 7 * 60, note: null }]
    const [row] = useWorkProjectGoalsStore().rows
    expect(row.stages.map((stage) => stage.current)).toEqual([false, true, false])
    expect(row.remainingMinutes).toBe(7 * 60)
    expect(row.forecastLabel).toBe('≈ 4 недели в текущем темпе')
  })

  it('без целей карточки нет', () => {
    useWorkProjectStore().items = [project('free', null)]
    expect(useWorkProjectGoalsStore().hasGoals).toBe(false)
  })
})
