import type { WorkGoalProgress, WorkProject } from '@/entities/WorkProject'

/** Проект в списке управления — с цветом, часами за всё время и прогрессом к цели. */
export interface WorkProjectRowView {
  project: WorkProject
  colorToken: string
  totalMinutes: number
  /** null — у проекта нет цели. */
  goal: WorkGoalProgress | null
}
