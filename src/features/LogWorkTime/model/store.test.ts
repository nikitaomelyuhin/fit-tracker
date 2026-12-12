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
      { id: 'site', name: 'Сайт', color: 0, archived: false },
      { id: 'old', name: 'Старый', color: 1, archived: true },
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

  it('без проектов — запись без проекта, чипов нет', () => {
    const form = useLogWorkTimeStore()
    form.prepare()
    expect(form.form.projectId).toBe(NO_PROJECT)
    expect(form.projectOptions).toEqual([])
  })
})
