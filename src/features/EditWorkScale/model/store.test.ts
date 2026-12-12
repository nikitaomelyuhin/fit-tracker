import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkSettingsStore } from '@/entities/WorkSettings'
import { useEditWorkScaleStore } from './store'

// Тестируем форму, а не сеть: клиент Supabase не нужен.
vi.mock('@/shared/supabase', () => ({ supabase: {} }))

describe('Форма шкалы дня', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('часы из формы (в том числе дробные) превращаются в минуты', () => {
    const form = useEditWorkScaleStore()
    form.setField('min', '1,5')
    expect(form.thresholds.min).toBe(90)
    expect(form.error).toBeNull()
    expect(form.canSubmit).toBe(true)
  })

  it('пороги не по возрастанию — ошибка и сохранять нельзя', () => {
    const form = useEditWorkScaleStore()
    form.setField('good', '5') // хорошо 5 ч > отлично 4 ч
    expect(form.error).not.toBeNull()
    expect(form.canSubmit).toBe(false)
  })

  it('пока поля не трогали, подхватывает шкалу с сервера и не считается несохранённой', () => {
    const form = useEditWorkScaleStore()
    useWorkSettingsStore().thresholds = { min: 120, good: 180, great: 300, top: 480 }
    expect(form.hasUnsavedInput).toBe(false)
    form.syncFromSettings()
    expect(form.form).toEqual({ min: '2', good: '3', great: '5', top: '8' })
    expect(form.isDirty).toBe(false)
  })

  it('правки пользователя не перетираются свежими данными', () => {
    const form = useEditWorkScaleStore()
    form.setField('top', '7')
    useWorkSettingsStore().thresholds = { min: 120, good: 180, great: 300, top: 480 }
    form.syncFromSettings()
    expect(form.form.top).toBe('7')
    expect(form.hasUnsavedInput).toBe(true)
  })
})
