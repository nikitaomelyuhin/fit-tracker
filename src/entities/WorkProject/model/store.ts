import { defineStore } from 'pinia'
import { supabase } from '@/shared/supabase'
import { deleteWithUndo } from '@/shared/lib/toast'
import { projectColorToken } from '@/shared/config/work'
import { mapWorkProject } from '../helpers/mapWorkProject'
import { nextProjectColor } from '../helpers/nextProjectColor'
import { stagesTotal } from '../helpers/stages'
import type { WorkProject, WorkProjectRow, WorkStage } from './types'

interface State {
  items: WorkProject[]
  loading: boolean
  error: string | null
}

function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ')
}

function byName(a: WorkProject, b: WorkProject): number {
  return a.name.localeCompare(b.name, 'ru')
}

/**
 * Справочник рабочих проектов. В отличие от записей часов, без интернета не
 * создаётся: проектов немного, заводятся редко, а локальный проект пришлось бы
 * потом перешивать во всех записях, сохранённых офлайн.
 */
export const useWorkProjectStore = defineStore('workProject', {
  state: (): State => ({ items: [], loading: false, error: null }),

  getters: {
    /** Проекты для выбора при записи — без архивных, по алфавиту. */
    active: (state): WorkProject[] => state.items.filter((item) => !item.archived).sort(byName),

    archivedList: (state): WorkProject[] => state.items.filter((item) => item.archived).sort(byName),

    byId(): (id: string | null) => WorkProject | null {
      return (id) => (id ? (this.items.find((item) => item.id === id) ?? null) : null)
    },

    /** Название для истории и графиков; запись без проекта или проект удалён — «Без проекта». */
    nameOf(): (id: string | null) => string {
      return (id) => this.byId(id)?.name ?? 'Без проекта'
    },

    /** CSS-переменная цвета проекта; без проекта — серый. */
    colorTokenOf(): (id: string | null) => string {
      return (id) => projectColorToken(this.byId(id)?.color ?? null)
    },

    /** Проект с таким названием уже есть (без учёта регистра). */
    hasName(): (name: string, exceptId?: string) => boolean {
      return (name, exceptId) => {
        const key = normalizeName(name).toLowerCase()
        return this.items.some((item) => item.id !== exceptId && item.name.toLowerCase() === key)
      }
    },
  },

  actions: {
    async load() {
      this.loading = true
      this.error = null
      const { data, error } = await supabase.from('work_projects').select('*').order('created_at')
      if (error) this.error = error.message
      else this.items = (data as WorkProjectRow[]).map(mapWorkProject)
      this.loading = false
    },

    replace(saved: WorkProject) {
      const index = this.items.findIndex((item) => item.id === saved.id)
      if (index >= 0) this.items[index] = saved
      else this.items.push(saved)
    },

    async add(rawName: string, goalMinutes: number | null = null): Promise<WorkProject | null> {
      this.error = null
      const name = normalizeName(rawName)
      if (!name) return null
      if (this.hasName(name)) {
        this.error = 'Такой проект уже есть'
        return null
      }
      const { data, error } = await supabase
        .from('work_projects')
        .insert({ name, color: nextProjectColor(this.items), goal_minutes: goalMinutes })
        .select()
        .single()
      if (error) {
        this.error = error.message
        return null
      }
      const saved = mapWorkProject(data as WorkProjectRow)
      this.items.push(saved)
      return saved
    },

    async rename(id: string, rawName: string): Promise<boolean> {
      this.error = null
      const name = normalizeName(rawName)
      if (!name) return false
      if (this.hasName(name, id)) {
        this.error = 'Такой проект уже есть'
        return false
      }
      return this.patch(id, { name })
    },

    /** Цель «N часов всего»; null — убрать цель. */
    async setGoal(id: string, goalMinutes: number | null): Promise<boolean> {
      this.error = null
      return this.patch(id, { goal_minutes: goalMinutes })
    },

    /** Разбить на уровни; цель проекта становится их суммой. */
    async setStages(id: string, stages: WorkStage[]): Promise<boolean> {
      this.error = null
      return this.patch(id, { stages, goal_minutes: stagesTotal(stages) })
    },

    /** Убрать уровни и оставить одну общую цель (или никакой). */
    async clearStages(id: string, goalMinutes: number | null): Promise<boolean> {
      this.error = null
      return this.patch(id, { stages: [], goal_minutes: goalMinutes })
    },

    /** В архив и обратно. Из архива проект возвращается со своим цветом, если тот не занят. */
    async setArchived(id: string, archived: boolean): Promise<boolean> {
      this.error = null
      const project = this.items.find((item) => item.id === id)
      if (!project) return false
      const others = this.items.filter((item) => item.id !== id)
      const colorTaken = others.some((item) => !item.archived && item.color === project.color)
      const color = !archived && (project.color == null || colorTaken) ? nextProjectColor(others) : project.color
      return this.patch(id, { archived, color })
    },

    async patch(
      id: string,
      patch: Partial<Pick<WorkProjectRow, 'name' | 'color' | 'archived' | 'goal_minutes' | 'stages'>>,
    ): Promise<boolean> {
      const { data, error } = await supabase.from('work_projects').update(patch).eq('id', id).select().single()
      if (error) {
        this.error = error.message
        return false
      }
      this.replace(mapWorkProject(data as WorkProjectRow))
      return true
    },

    /** Удалить с отменой. Записи часов останутся — в истории они станут «без проекта». */
    remove(id: string) {
      const item = this.items.find((project) => project.id === id)
      if (!item) return
      deleteWithUndo({
        text: `Проект «${item.name}» удалён`,
        apply: () => {
          this.items = this.items.filter((project) => project.id !== id)
        },
        revert: () => {
          if (!this.items.some((project) => project.id === id)) this.items.push(item)
        },
        commit: async () => {
          const { error } = await supabase.from('work_projects').delete().eq('id', id)
          if (error) this.error = error.message
          return !error
        },
      })
    },
  },
})
