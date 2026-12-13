import { describe, expect, it } from 'vitest'
import { groupByWeek, weekDelta } from './weeks'

describe('недели', () => {
  it('раскладывает записи по неделям пн → вс и по проектам', () => {
    const weeks = groupByWeek([
      { id: 'a', date: '2026-12-07', projectId: 'site', minutes: 60, note: null }, // пн
      { id: 'b', date: '2026-12-13', projectId: 'site', minutes: 30, note: null }, // вс — та же неделя
      { id: 'c', date: '2026-12-13', projectId: null, minutes: 15, note: null },
      { id: 'd', date: '2026-12-14', projectId: 'site', minutes: 120, note: null }, // пн — следующая
    ])
    expect([...weeks.keys()]).toEqual(['2026-12-07', '2026-12-14'])
    expect(weeks.get('2026-12-07')?.totalMinutes).toBe(105)
    expect(weeks.get('2026-12-07')?.byProject.get('site')).toBe(90)
    expect(weeks.get('2026-12-07')?.byProject.get(null)).toBe(15)
  })

  it('разница с прошлой неделей; меньше получаса — «как прошлая»', () => {
    expect(weekDelta(600, 420)).toEqual({ minutes: 180, text: '+3 ч', tone: 'up' })
    expect(weekDelta(270, 420)).toEqual({ minutes: -150, text: '−2,5 ч', tone: 'down' })
    expect(weekDelta(430, 420).tone).toBe('flat')
  })
})
