import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useLifeValueStore } from '@/entities/LifeValue'
import { useEditLifeAspectStore } from './store'

// Тестируем форму, а не сеть: клиент Supabase не нужен.
vi.mock('@/shared/supabase', () => ({ supabase: {} }))

describe('Правка аспекта «Жизни»', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('поля заполняются сохранённым, изменений сразу нет', () => {
    useLifeValueStore().items = [{ key: 'income.own', value: 12.5 }]
    const form = useEditLifeAspectStore()
    form.open('income')
    expect(form.form.numbers['income.own']).toBe('12,5')
    expect(form.changes).toEqual([])
    expect(form.canSubmit).toBe(false)
  })

  it('число с запятой и пробелами — изменение, пустое поле — удаление значения', () => {
    useLifeValueStore().items = [{ key: 'income.salary', value: 225 }]
    const form = useEditLifeAspectStore()
    form.open('income')
    form.setNumber('income.own', '1 000,5')
    form.setNumber('income.salary', '')
    expect(form.changes).toEqual([
      { key: 'income.salary', value: null },
      { key: 'income.own', value: 1000.5 },
    ])
    expect(form.canSubmit).toBe(true)
  })

  it('субъективный процент больше 100 — ошибка, сохранять нельзя', () => {
    const form = useEditLifeAspectStore()
    form.open('personality')
    form.setNumber('personality.speech', '120')
    expect(form.errors['personality.speech']).toBeDefined()
    expect(form.canSubmit).toBe(false)
  })

  it('снятая отметка «сделано на старте» сохраняется явным нулём', () => {
    const form = useEditLifeAspectStore()
    form.open('living')
    expect(form.form.stages['living.housing.flat']).toBe(true)
    form.toggleStage('living.housing', 'flat')
    expect(form.changes).toEqual([{ key: 'living.housing.flat', value: 0 }])
  })

  it('процент сверху считается по черновику', () => {
    const form = useEditLifeAspectStore()
    form.open('income')
    form.setNumber('income.own', '500')
    expect(form.draftPercent).toBeCloseTo(49.5, 5)
  })
})
