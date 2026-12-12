import type { WorkLevel } from '@/shared/types/work'

/** Запись в истории — с названием и цветом проекта. */
export interface WorkHistoryEntry {
  id: string
  projectName: string
  colorToken: string
  minutes: number
  note: string | null
  pending: boolean
}

/** День в истории: итог, уровень и записи. */
export interface WorkHistoryDay {
  date: string
  minutes: number
  level: WorkLevel
  entries: WorkHistoryEntry[]
}
