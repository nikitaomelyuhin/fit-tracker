export interface WorkProject {
  id: string
  name: string
  /** Номер цвета палитры проектов (0–7); null — цвета кончились, проект серый. */
  color: number | null
  /** В архиве: не предлагается при записи, но остаётся в истории и графиках. */
  archived: boolean
}

/** Строка из таблицы Supabase work_projects (snake_case). */
export interface WorkProjectRow {
  id: string
  name: string
  color: number | null
  archived: boolean
}
