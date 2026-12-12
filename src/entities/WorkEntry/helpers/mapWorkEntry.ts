import type { WorkEntry, WorkEntryRow } from '../model/types'

/** Преобразует строку Supabase (snake_case) в доменную модель. */
export function mapWorkEntry(row: WorkEntryRow): WorkEntry {
  return {
    id: row.id,
    date: row.date,
    projectId: row.project_id ?? null,
    minutes: Number(row.minutes),
    note: row.note ?? null,
  }
}
