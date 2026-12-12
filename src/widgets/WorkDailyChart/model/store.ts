import { defineStore } from 'pinia'
import { useWorkEntryStore, type WorkRangeSummary } from '@/entities/WorkEntry'
import { useWorkSettingsStore } from '@/entities/WorkSettings'
import { addDays, datesInRange } from '@/shared/lib/date'
import { today } from '@/shared/lib/today'
import type { WorkChartRange, WorkDailyRow } from './types'

export const WORK_CHART_RANGES: { value: WorkChartRange; label: string }[] = [
  { value: '30', label: '30 дней' },
  { value: '90', label: '90 дней' },
]

/** Часы по дням за последние 30/90 дней — пустые дни тоже на графике, нулём. */
export const useWorkDailyChartStore = defineStore('workDailyChart', {
  state: () => ({ range: '30' as WorkChartRange }),

  getters: {
    from: (state): string => addDays(today.value, -(Number(state.range) - 1)),

    rows(): WorkDailyRow[] {
      const entries = useWorkEntryStore()
      const settings = useWorkSettingsStore()
      return datesInRange(this.from, today.value).map((date) => {
        const minutes = entries.minutesOn(date)
        return { date, minutes, level: settings.levelFor(minutes) }
      })
    },

    summary(): WorkRangeSummary {
      return useWorkEntryStore().summarize(this.from, today.value)
    },

    hasData(): boolean {
      return this.summary.activeDays > 0
    },
  },
})
