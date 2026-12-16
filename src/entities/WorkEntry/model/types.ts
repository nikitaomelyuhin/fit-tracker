export interface WorkEntry {
  id: string
  date: string // YYYY-MM-DD
  /** null — без проекта (не выбран или проект потом удалили). */
  projectId: string | null
  minutes: number
  note: string | null
}

export interface WorkEntryInput {
  date: string
  projectId: string | null
  minutes: number
  note: string | null
}

/** Строка из таблицы Supabase work_entries (snake_case). */
export interface WorkEntryRow {
  id: string
  date: string
  project_id: string | null
  minutes: number
  note: string | null
}

/** Один день истории: сумма и записи. */
export interface WorkDay {
  date: string
  minutes: number
  entries: WorkEntry[]
}

/** Сводка за набор дней (неделя, месяц, период графика). */
export interface WorkRangeSummary {
  totalMinutes: number
  /** Дней с любой записью. */
  activeDays: number
  /** Дней, где взят минимум шкалы. */
  daysAtMin: number
  /** Дней уровня «топ». */
  topDays: number
  /** Сколько дней периода учтено в среднем: прошедшие плюс сегодня, если сегодня уже что-то записано. */
  countedDays: number
  /** Средние минуты в день по учтённым дням; день без записей считается нулём. */
  averageMinutes: number
}

/** Минуты по проекту за период; projectId null — «без проекта». */
export interface WorkProjectTotal {
  projectId: string | null
  minutes: number
}

/** Стрик: сколько дней подряд сейчас и самая длинная серия. */
export interface WorkStreak {
  current: number
  best: number
}
