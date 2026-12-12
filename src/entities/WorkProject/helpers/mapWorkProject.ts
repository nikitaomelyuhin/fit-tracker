import type { WorkProject, WorkProjectRow } from '../model/types'

/** Преобразует строку Supabase в доменную модель. */
export function mapWorkProject(row: WorkProjectRow): WorkProject {
  return {
    id: row.id,
    name: row.name,
    color: row.color ?? null,
    archived: Boolean(row.archived),
    goalMinutes: row.goal_minutes ?? null,
  }
}
