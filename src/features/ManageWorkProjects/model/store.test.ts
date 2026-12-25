import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkProjectStore, type WorkProject } from '@/entities/WorkProject'
import { useManageWorkProjectsStore } from './store'

vi.mock('@/shared/supabase', () => ({ supabase: {} }))

const SPEECH: WorkProject = { id: 'a', name: 'Речь', color: 0, archived: false, goalMinutes: 3000, stages: [] }

describe('Уровни в правке проекта', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    useWorkProjectStore().items = [{ ...SPEECH }]
  })

  it('первый уровень забирает часы общей цели, последний удалённый — возвращает', () => {
    const store = useManageWorkProjectsStore()
    store.startEdit(SPEECH)
    store.addStage()
    expect(store.editStages[0].hours).toBe('50')
    store.editStages[0].hours = '60'
    store.removeStage(0)
    expect(store.editGoal).toBe('60')
  })

  it('недописанный уровень не сохранить, совсем пустой — просто пропускается', async () => {
    const projects = useWorkProjectStore()
    const setStages = vi.spyOn(projects, 'setStages').mockResolvedValue(true)
    const store = useManageWorkProjectsStore()
    store.startEdit(SPEECH)
    store.addStage()
    expect(store.canSaveEdit).toBe(false)
    store.editStages[0].name = 'Начало'
    store.addStage()
    expect(store.canSaveEdit).toBe(true)
    store.editStages[1].hours = 'abc'
    expect(store.editGoalError).not.toBeNull()
    store.editStages[1].name = 'Средний'
    store.editStages[1].hours = '100'
    store.moveStageUp(1)
    await store.saveEdit()
    expect(setStages).toHaveBeenCalledWith('a', [
      { name: 'Средний', minutes: 6000 },
      { name: 'Начало', minutes: 3000 },
    ])
    expect(store.editingId).toBeNull()
  })

  it('убрал все уровни — остаётся общая цель', async () => {
    const projects = useWorkProjectStore()
    const clearStages = vi.spyOn(projects, 'clearStages').mockResolvedValue(true)
    projects.items = [{ ...SPEECH, stages: [{ name: 'Начало', minutes: 3000 }] }]
    const store = useManageWorkProjectsStore()
    store.startEdit(projects.items[0])
    store.removeStage(0)
    await store.saveEdit()
    expect(clearStages).toHaveBeenCalledWith('a', 3000)
  })
})
