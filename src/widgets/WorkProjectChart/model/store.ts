import { defineStore } from 'pinia'
import { useWorkEntryStore } from '@/entities/WorkEntry'
import { useWorkProjectStore } from '@/entities/WorkProject'
import { addDays, mondayOf } from '@/shared/lib/date'
import { today } from '@/shared/lib/today'
import type { WorkProjectSeries, WorkProjectShare } from './types'

/** Сколько недель на графике по проектам. */
const WEEKS = 12
/** Период для долей проектов (дней). */
export const WORK_SHARE_DAYS = 30

/**
 * Порядок серий — по закреплённому за проектом цвету, а не по часам: тогда проект
 * не меняет место в стопке, когда другой его обгоняет. «Без проекта» — последним.
 */
function seriesOrder(a: { projectId: string | null }, b: { projectId: string | null }): number {
  const projects = useWorkProjectStore()
  const rank = (id: string | null) => (id == null ? Number.MAX_SAFE_INTEGER : (projects.byId(id)?.color ?? 99))
  return rank(a.projectId) - rank(b.projectId) || projects.nameOf(a.projectId).localeCompare(projects.nameOf(b.projectId), 'ru')
}

/** Часы по проектам: стопки по неделям и доли за последние 30 дней. */
export const useWorkProjectChartStore = defineStore('workProjectChart', {
  getters: {
    weekStarts: (): string[] => {
      const current = mondayOf(today.value)
      return Array.from({ length: WEEKS }, (_, index) => addDays(current, -7 * (WEEKS - 1 - index)))
    },

    series(): WorkProjectSeries[] {
      const projects = useWorkProjectStore()
      const indexByWeek = new Map(this.weekStarts.map((week, index) => [week, index]))
      const byProject = new Map<string | null, number[]>()
      for (const entry of useWorkEntryStore().items) {
        const index = indexByWeek.get(mondayOf(entry.date))
        if (index == null) continue
        const minutes = byProject.get(entry.projectId) ?? new Array<number>(WEEKS).fill(0)
        minutes[index] += entry.minutes
        byProject.set(entry.projectId, minutes)
      }
      return [...byProject.entries()]
        .map(([projectId, minutes]) => ({
          projectId,
          name: projects.nameOf(projectId),
          colorToken: projects.colorTokenOf(projectId),
          minutes,
        }))
        .sort(seriesOrder)
    },

    shares: (): WorkProjectShare[] => {
      const projects = useWorkProjectStore()
      const totals = useWorkEntryStore().projectTotals(addDays(today.value, -(WORK_SHARE_DAYS - 1)), today.value)
      const sum = totals.reduce((acc, total) => acc + total.minutes, 0)
      return totals.map((total) => ({
        projectId: total.projectId,
        name: projects.nameOf(total.projectId),
        colorToken: projects.colorTokenOf(total.projectId),
        minutes: total.minutes,
        percent: sum ? Math.round((total.minutes / sum) * 100) : 0,
      }))
    },
  },
})
