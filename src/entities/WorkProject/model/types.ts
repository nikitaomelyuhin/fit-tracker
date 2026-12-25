/** Уровень проекта: «Начало — 50 ч». */
export interface WorkStage {
  name: string
  minutes: number
}

export interface WorkProject {
  id: string
  name: string
  /** Номер цвета палитры проектов (0–7); null — цвета кончились, проект серый. */
  color: number | null
  /** В архиве: не предлагается при записи, но остаётся в истории и графиках. */
  archived: boolean
  /** Цель — сколько часов всего отвести на проект (в минутах); null — без цели. Есть уровни — их сумма. */
  goalMinutes: number | null
  /** Уровни по порядку; пусто — проект без уровней. */
  stages: WorkStage[]
}

/** Строка из таблицы Supabase work_projects (snake_case). */
export interface WorkProjectRow {
  id: string
  name: string
  color: number | null
  archived: boolean
  goal_minutes: number | null
  /** Колонки может ещё не быть, если не выполнен свежий work.sql. */
  stages?: WorkStage[] | null
}

/** Прогресс проекта к цели «N часов всего». */
export interface WorkGoalProgress {
  goalMinutes: number
  doneMinutes: number
  /** Сколько осталось; 0, если цель уже выполнена. */
  remainingMinutes: number
  /** Сколько сверх цели; 0, пока не выполнена. */
  overMinutes: number
  /** 0–100, для полоски. */
  percent: number
  reached: boolean
}

/** Уровень с прогрессом: часы проекта заполняют уровни по порядку. */
export interface WorkStageProgress {
  name: string
  progress: WorkGoalProgress
  /** Первый незаконченный — на нём сейчас и идёт работа. */
  current: boolean
}

/** Разобранное поле «Цель, ч»: минуты (null — без цели) или текст ошибки. */
export type ParsedProjectGoal = { goalMinutes: number | null; error: null } | { goalMinutes: null; error: string }
