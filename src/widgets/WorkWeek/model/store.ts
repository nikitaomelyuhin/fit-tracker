import { defineStore } from 'pinia'
import { useWorkEntryStore, type WorkRangeSummary } from '@/entities/WorkEntry'
import { addDays, datesInRange, mondayOf, weekdayShort } from '@/shared/lib/date'
import { formatHours } from '@/shared/lib/duration'
import { today } from '@/shared/lib/today'
import type { WorkStripDay } from '@/shared/types/work'

/** Текущая неделя (пн → вс): часы, среднее, дни с минимумом и сравнение с прошлой. */
export const useWorkWeekStore = defineStore('workWeek', {
  getters: {
    weekStart: (): string => mondayOf(today.value),

    summary(): WorkRangeSummary {
      return useWorkEntryStore().summarize(this.weekStart, addDays(this.weekStart, 6))
    },

    /** Сколько дней недели уже наступило — «дней с минимумом: 3 из 5». */
    daysSoFar(): number {
      return datesInRange(this.weekStart, today.value).length
    },

    /** Тот же отрезок прошлой недели (пн → тот же день недели), чтобы сравнение было честным. */
    previousTotal(): number {
      const start = addDays(this.weekStart, -7)
      return useWorkEntryStore().summarize(start, addDays(start, this.daysSoFar - 1)).totalMinutes
    },

    /** «+3 ч к прошлой (Пн–Сб)»; пусто, если на прошлой неделе за этот отрезок ничего нет. */
    deltaText(): string {
      if (!this.previousTotal) return ''
      const diff = this.summary.totalMinutes - this.previousTotal
      const span =
        this.daysSoFar < 7 ? ` (${weekdayShort(this.weekStart)}–${weekdayShort(today.value)})` : ''
      if (Math.abs(diff) < 30) return `как на прошлой${span}`
      return `${diff > 0 ? '+' : '−'}${formatHours(Math.abs(diff))} ч к прошлой${span}`
    },

    days(): WorkStripDay[] {
      return useWorkEntryStore().weekDays(this.weekStart)
    },
  },
})
