import { defineStore } from 'pinia'
import { goalForecastDays, goalProgress, stageProgress, useWorkProjectStore } from '@/entities/WorkProject'
import { useWorkEntryStore } from '@/entities/WorkEntry'
import { projectColorToken, WORK_GOAL_PACE_DAYS } from '@/shared/config/work'
import { addDays } from '@/shared/lib/date'
import { pluralRu } from '@/shared/lib/plural'
import { today } from '@/shared/lib/today'
import type { WorkProjectGoalRow } from './types'

/** «≈ 5 дней», «≈ 3 недели», «≈ 2 месяца» — сколько ещё до цели в текущем темпе. */
function forecastLabel(days: number | null): string {
  if (days == null || days <= 0) return ''
  if (days < 14) return `≈ ${days} ${pluralRu(days, ['день', 'дня', 'дней'])} в текущем темпе`
  if (days < 60) {
    const weeks = Math.round(days / 7)
    return `≈ ${weeks} ${pluralRu(weeks, ['неделя', 'недели', 'недель'])} в текущем темпе`
  }
  const months = Math.round(days / 30)
  return `≈ ${months} ${pluralRu(months, ['месяц', 'месяца', 'месяцев'])} в текущем темпе`
}

/** Цели проектов «N часов всего»: сколько сделано, сколько осталось и когда закончу. */
export const useWorkProjectGoalsStore = defineStore('workProjectGoals', {
  getters: {
    /** Невыполненные — сверху, ближние к финишу первыми; выполненные — в конце. */
    rows(): WorkProjectGoalRow[] {
      const entries = useWorkEntryStore()
      const recent = entries.projectTotals(addDays(today.value, -(WORK_GOAL_PACE_DAYS - 1)), today.value)
      const rows: WorkProjectGoalRow[] = []
      for (const project of useWorkProjectStore().active) {
        const done = entries.totalForProject(project.id)
        const progress = goalProgress(done, project.goalMinutes)
        if (!progress) continue
        const stages = stageProgress(done, project.stages)
        // С уровнями ближайшая цель — конец текущего, а не всего проекта.
        const remainingMinutes = stages.find((stage) => stage.current)?.progress.remainingMinutes ?? progress.remainingMinutes
        const recentMinutes = recent.find((total) => total.projectId === project.id)?.minutes ?? 0
        rows.push({
          id: project.id,
          name: project.name,
          colorToken: projectColorToken(project.color),
          progress,
          stages,
          remainingMinutes,
          forecastLabel: forecastLabel(goalForecastDays(remainingMinutes, recentMinutes, WORK_GOAL_PACE_DAYS)),
        })
      }
      return rows.sort(
        (a, b) => Number(a.progress.reached) - Number(b.progress.reached) || b.progress.percent - a.progress.percent,
      )
    },

    hasGoals(): boolean {
      return this.rows.length > 0
    },
  },
})
