import type { WorkGoalProgress, WorkProject, WorkStageProgress } from '@/entities/WorkProject'

/** Проект в списке управления — с цветом, часами за всё время и прогрессом к цели. */
export interface WorkProjectRowView {
  project: WorkProject
  colorToken: string
  totalMinutes: number
  /** null — у проекта нет цели. */
  goal: WorkGoalProgress | null
  /** Пусто — проект не разбит на уровни. */
  stages: WorkStageProgress[]
}

/** Черновик уровня в форме правки. key — только для списка на экране. */
export interface WorkStageDraft {
  key: number
  name: string
  hours: string
}
