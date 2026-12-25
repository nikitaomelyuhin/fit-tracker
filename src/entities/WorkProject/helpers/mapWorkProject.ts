import { stagesTotal } from './stages'
import type { WorkProject, WorkProjectRow } from '../model/types'

/** Преобразует строку Supabase в доменную модель. */
export function mapWorkProject(row: WorkProjectRow): WorkProject {
  const stages = Array.isArray(row.stages) ? row.stages : []
  return {
    id: row.id,
    name: row.name,
    color: row.color ?? null,
    archived: Boolean(row.archived),
    goalMinutes: stages.length ? stagesTotal(stages) : (row.goal_minutes ?? null),
    stages,
  }
}
