import type { WorkGoalProgress } from '@/entities/WorkProject'

/** Проект с целью на вкладке «Сегодня». */
export interface WorkProjectGoalRow {
  id: string
  name: string
  colorToken: string
  progress: WorkGoalProgress
  /** «≈ 3 недели в текущем темпе»; пусто, если цель выполнена или по проекту давно не работали. */
  forecastLabel: string
}
