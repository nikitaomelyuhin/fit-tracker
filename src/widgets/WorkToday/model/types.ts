/** Запись часов в списке — с названием и цветом проекта. */
export interface WorkEntryView {
  id: string
  projectName: string
  colorToken: string
  minutes: number
  note: string | null
  pending: boolean
}

/** Отметка порога на полоске дня (позиция в % от топа). */
export interface WorkScaleTick {
  key: string
  /** «2 ч» — подпись под засечкой. */
  hoursLabel: string
  percent: number
}
