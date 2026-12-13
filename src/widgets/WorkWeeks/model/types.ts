import type { WorkLevel, WorkStripDay } from '@/shared/types/work'

/** Часы одной недели: сумма и минуты по проектам (projectId null — «без проекта»). */
export interface WorkWeekBucket {
  totalMinutes: number
  byProject: Map<string | null, number>
}

/** Изменение недели к прошлой. */
export interface WorkWeekDelta {
  /** Разница в минутах со знаком. */
  minutes: number
  /** Коротко: «+3 ч», «−2,5 ч», «как прошлая». */
  text: string
  tone: 'up' | 'down' | 'flat'
}

/** Проект в неделе: часы и доля от всей недели. */
export interface WorkWeekProject {
  projectId: string | null
  name: string
  colorToken: string
  minutes: number
  percent: number
}

/** Сколько дней недели пришлось на уровень шкалы. */
export interface WorkWeekLevelCount {
  level: Exclude<WorkLevel, 'none'>
  days: number
}

/** Разбор одной недели — «как прошла неделя». */
export interface WorkWeekReview {
  weekStart: string
  /** «7–13 дек». */
  title: string
  isCurrent: boolean
  totalMinutes: number
  activeDays: number
  /** Сколько дней недели уже наступило: у прошедших 7, у текущей — по сегодня. */
  daysSoFar: number
  averagePerActiveDay: number
  bestDay: { weekday: string; minutes: number } | null
  delta: WorkWeekDelta | null
  /** «+3 ч к прошлой (Пн–Сб)»; пусто, если сравнивать не с чем. */
  deltaText: string
  days: WorkStripDay[]
  /** Уровни дней, от топа вниз; только те, что были. */
  levels: WorkWeekLevelCount[]
  projects: WorkWeekProject[]
  /** Больше часов не было ни в одной неделе. */
  isRecord: boolean
}

/** Сегмент полоски недели: проект и его ширина в процентах от самой длинной недели списка. */
export interface WorkWeekSegment {
  projectId: string | null
  name: string
  colorToken: string
  minutes: number
  width: number
}

/** Неделя в списке недель. */
export interface WorkWeekRow {
  weekStart: string
  label: string
  isCurrent: boolean
  isBest: boolean
  totalMinutes: number
  activeDays: number
  segments: WorkWeekSegment[]
  delta: WorkWeekDelta | null
}

/** Проект в легенде полосок. */
export interface WorkWeekLegendItem {
  projectId: string | null
  name: string
  colorToken: string
}
