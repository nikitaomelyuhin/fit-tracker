import type { WorkGoalProgress, WorkStageProgress } from '@/entities/WorkProject'

/** Проект с целью на вкладке «Сегодня». */
export interface WorkProjectGoalRow {
  id: string
  name: string
  colorToken: string
  progress: WorkGoalProgress
  /** Уровни проекта; пусто — одна общая цель. */
  stages: WorkStageProgress[]
  /** Сколько минут осталось до конца текущего уровня, а без уровней — до цели. */
  remainingMinutes: number
  /** «≈ 3 недели в текущем темпе»; пусто, если цель выполнена или по проекту давно не работали. */
  forecastLabel: string
}
