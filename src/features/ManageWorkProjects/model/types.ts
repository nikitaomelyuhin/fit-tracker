import type { WorkProject } from '@/entities/WorkProject'

/** Проект в списке управления — с цветом и часами за всё время. */
export interface WorkProjectRowView {
  project: WorkProject
  colorToken: string
  totalMinutes: number
}
