import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkEntryStore } from '@/entities/WorkEntry'
import { useWorkProjectStore } from '@/entities/WorkProject'
import { addDays, mondayOf, todayISO } from '@/shared/lib/date'
import { useWorkWeeksStore } from './store'

vi.mock('@/shared/supabase', () => ({ supabase: {} }))

const TODAY = todayISO()
const MONDAY = mondayOf(TODAY)
const WEEK_1 = addDays(MONDAY, -7)
const WEEK_2 = addDays(MONDAY, -14)
const WEEK_3 = addDays(MONDAY, -21)

let id = 0
function entry(date: string, hours: number, projectId: string | null = 'site') {
  return { id: String(++id), date, projectId, minutes: hours * 60, note: null }
}

describe('Итоги недель', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    useWorkProjectStore().items = [
      { id: 'site', name: 'Сайт', color: 0, archived: false, goalMinutes: null, stages: [] },
      { id: 'app', name: 'Приложение', color: 1, archived: false, goalMinutes: null, stages: [] },
    ]
  })

  it('список — от текущей недели до первой записи, пустые недели нулём', () => {
    useWorkEntryStore().items = [entry(WEEK_3, 10), entry(WEEK_1, 4), entry(addDays(WEEK_1, 1), 6, 'app')]
    const weeks = useWorkWeeksStore()

    expect(weeks.rows.map((row) => row.weekStart)).toEqual([MONDAY, WEEK_1, WEEK_2, WEEK_3])
    expect(weeks.rows.map((row) => row.totalMinutes)).toEqual([0, 600, 0, 600])
    // Самой первой неделе не с чем сравнивать.
    expect(weeks.rows[3].delta).toBeNull()
    expect(weeks.rows[2].delta?.text).toBe('−10 ч')
    // Сегменты в порядке цветов проектов, ширина — от самой длинной недели.
    expect(weeks.rows[1].segments.map((segment) => [segment.projectId, segment.width])).toEqual([
      ['site', 40],
      ['app', 60],
    ])
    // Две недели по 10 ч — обе лучшие.
    expect(weeks.rows.filter((row) => row.isBest).map((row) => row.weekStart)).toEqual([WEEK_1, WEEK_3])
    // Средняя полная неделя: 20 ч за 3 недели.
    expect(weeks.averageWeek).toEqual({ minutes: 400, weeks: 3 })
    expect(weeks.legend.map((item) => item.projectId)).toEqual(['site', 'app'])
  })

  it('текущая неделя сравнивается с тем же отрезком прошлой', () => {
    useWorkEntryStore().items = [entry(WEEK_1, 2), entry(addDays(WEEK_1, 6), 8), entry(MONDAY, 5)]
    const weeks = useWorkWeeksStore()
    const isSunday = TODAY === addDays(MONDAY, 6)

    // До воскресенья воскресенье прошлой недели в сравнение не идёт: 5 ч против 2 ч.
    expect(weeks.rows[0].delta?.minutes).toBe(isSunday ? -300 : 180)
    expect(weeks.review.deltaText.includes('(Пн–')).toBe(!isSunday)
  })

  it('разбор недели: дни, лучший день, уровни и проекты', () => {
    useWorkEntryStore().items = [
      entry(WEEK_2, 1),
      entry(WEEK_1, 3),
      entry(WEEK_1, 1, 'app'),
      entry(addDays(WEEK_1, 2), 9),
      entry(addDays(WEEK_1, 4), 0.5, null),
    ]
    const weeks = useWorkWeeksStore()
    weeks.select(WEEK_1)
    const review = weeks.review

    expect(review.isCurrent).toBe(false)
    expect(review.totalMinutes).toBe(810)
    expect(review.activeDays).toBe(3)
    expect(review.daysSoFar).toBe(7)
    expect(review.averagePerActiveDay).toBe(270)
    expect(review.bestDay).toEqual({ weekday: 'Ср', minutes: 540 })
    expect(review.deltaText).toBe('+12,5 ч к прошлой')
    expect(review.isRecord).toBe(true)
    // Проекты — от большего к меньшему, доли от всей недели.
    expect(review.projects.map((item) => [item.name, item.percent])).toEqual([
      ['Сайт', 89],
      ['Приложение', 7],
      ['Без проекта', 4],
    ])
    // По шкале по умолчанию: 9 ч — топ, 4 ч — хорошо или выше, 0,5 ч — ниже минимума.
    expect(review.levels[0]).toEqual({ level: 'top', days: 1 })
    expect(review.levels.at(-1)).toEqual({ level: 'below', days: 1 })
    expect(review.levels.reduce((sum, item) => sum + item.days, 0)).toBe(3)
  })

  it('листает только между первой неделей с записями и текущей', () => {
    useWorkEntryStore().items = [entry(WEEK_1, 2)]
    const weeks = useWorkWeeksStore()

    expect(weeks.canGoForward).toBe(false)
    weeks.shiftWeek(1)
    expect(weeks.weekStart).toBe(MONDAY)

    weeks.shiftWeek(-1)
    expect(weeks.weekStart).toBe(WEEK_1)
    expect(weeks.canGoBack).toBe(false)
    weeks.shiftWeek(-1)
    expect(weeks.weekStart).toBe(WEEK_1)

    weeks.goToCurrent()
    expect(weeks.weekStart).toBe(MONDAY)
  })

  it('рекорд — с точностью до показанной десятой часа', () => {
    useWorkEntryStore().items = [entry(WEEK_2, 3), entry(WEEK_1, 21.8), { ...entry(MONDAY, 0), minutes: 21.8 * 60 - 2 }]
    const weeks = useWorkWeeksStore()
    // 21,8 ч и 21,8 ч без двух минут на экране одинаковые — рекордные обе.
    expect(weeks.rows.filter((row) => row.isBest).map((row) => row.weekStart)).toEqual([MONDAY, WEEK_1])
    expect(weeks.review.isRecord).toBe(true)
  })
})
