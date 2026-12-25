import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkEntryStore } from '@/entities/WorkEntry'
import { useWorkProjectStore } from '@/entities/WorkProject'
import { todayISO } from '@/shared/lib/date'
import { NO_PROJECT, useLogWorkTimeStore } from './store'

// Тестируем форму, а не сеть: клиент Supabase не нужен.
vi.mock('@/shared/supabase', () => ({ supabase: {} }))

const TODAY = todayISO()

describe('Форма записи часов', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('часы и минуты складываются, быстрый чип раскладывает их обратно', () => {
    const form = useLogWorkTimeStore()
    form.applyPreset(90)
    expect(form.form.hours).toBe('1')
    expect(form.form.minutes).toBe('30')
    expect(form.totalMinutes).toBe(90)
    expect(form.activePreset).toBe('90')
    expect(form.canSubmit).toBe(true)
  })

  it('показывает, каким станет день вместе с уже записанным', () => {
    useWorkEntryStore().items = [{ id: 'a', date: TODAY, projectId: null, minutes: 200, note: null }]
    const form = useLogWorkTimeStore()
    form.form.hours = '3'
    expect(form.dayMinutes).toBe(200)
    expect(form.dayLevelAfter).toBe('top') // 200 + 180 = 380 мин ≥ 6 ч
  })

  it('не даёт записать больше суток за день и ноль', () => {
    useWorkEntryStore().items = [{ id: 'a', date: TODAY, projectId: null, minutes: 20 * 60, note: null }]
    const form = useLogWorkTimeStore()
    form.form.hours = '5'
    expect(form.durationError).not.toBeNull()
    expect(form.canSubmit).toBe(false)

    form.form.hours = '0'
    expect(form.canSubmit).toBe(false)
  })

  it('по умолчанию предлагает проект последней записи, но не архивный', () => {
    useWorkProjectStore().items = [
      { id: 'site', name: 'Сайт', color: 0, archived: false, goalMinutes: null, stages: [] },
      { id: 'old', name: 'Старый', color: 1, archived: true, goalMinutes: null, stages: [] },
    ]
    const entries = useWorkEntryStore()
    entries.items = [{ id: 'a', date: TODAY, projectId: 'site', minutes: 60, note: null }]
    const form = useLogWorkTimeStore()
    form.prepare()
    expect(form.form.projectId).toBe('site')

    entries.items.push({ id: 'b', date: TODAY, projectId: 'old', minutes: 30, note: null })
    form.prepare()
    expect(form.form.projectId).toBe('site') // архивный не подставляем — берём первый активный
  })

  it('показывает, сколько станет по цели проекта вместе с введённым', () => {
    useWorkProjectStore().items = [{ id: 'site', name: 'Сайт', color: 0, archived: false, goalMinutes: 40 * 60, stages: [] }]
    // 39 ч накоплено раньше (за сегодня ничего — иначе упрёмся в «24 часа в сутках»).
    useWorkEntryStore().items = [{ id: 'a', date: '2026-01-10', projectId: 'site', minutes: 39 * 60, note: null }]
    const form = useLogWorkTimeStore()
    form.setProject('site')
    expect(form.projectGoal?.doneMinutes).toBe(39 * 60)
    expect(form.projectGoal?.reached).toBe(false)

    form.form.hours = '1,5'
    expect(form.projectGoal?.doneMinutes).toBe(40.5 * 60)
    expect(form.projectGoal?.reached).toBe(true)

    form.setProject(NO_PROJECT)
    expect(form.projectGoal).toBeNull()
  })

  it('с уровнями показывает текущий уровень и видит, что введённое его закрывает', () => {
    const stages = [
      { name: 'Начало', minutes: 50 * 60 },
      { name: 'Средний', minutes: 100 * 60 },
    ]
    useWorkProjectStore().items = [{ id: 'a', name: 'Речь', color: 0, archived: false, goalMinutes: 150 * 60, stages }]
    useWorkEntryStore().items = [{ id: 'e', date: '2026-01-10', projectId: 'a', minutes: 49 * 60, note: null }]
    const form = useLogWorkTimeStore()
    form.setProject('a')
    expect(form.projectStage).toMatchObject({ name: 'Начало', progress: { doneMinutes: 49 * 60, reached: false } })
    form.form.hours = '2'
    expect(form.projectStage).toMatchObject({ name: 'Начало', progress: { doneMinutes: 50 * 60, reached: true } })
  })

  it('без проектов — запись без проекта, чипов нет', () => {
    const form = useLogWorkTimeStore()
    form.prepare()
    expect(form.form.projectId).toBe(NO_PROJECT)
    expect(form.projectOptions).toEqual([])
  })
})
