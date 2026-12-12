/** Серия графика по неделям: один проект и его минуты в каждой неделе. */
export interface WorkProjectSeries {
  projectId: string | null
  name: string
  colorToken: string
  /** Минуты по неделям, в порядке weekStarts. */
  minutes: number[]
}

/** Доля проекта за период. */
export interface WorkProjectShare {
  projectId: string | null
  name: string
  colorToken: string
  minutes: number
  percent: number
}
