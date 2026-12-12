import { defineStore } from 'pinia'
import { useWorkEntryStore, type WorkRangeSummary } from '@/entities/WorkEntry'
import { useWorkProjectStore } from '@/entities/WorkProject'
import { useWorkSettingsStore } from '@/entities/WorkSettings'
import { addDays, addMonths, monthOf } from '@/shared/lib/date'
import { today } from '@/shared/lib/today'
import type { WorkLevel } from '@/shared/types/work'
import { monthGridDates } from '../helpers/monthGrid'
import type { WorkCalendarCell, WorkCalendarEntry } from './types'

interface State {
  /** Показанный месяц, YYYY-MM. */
  month: string
  /** Выбранный день — его записи показываются под календарём. */
  selectedDate: string
}

/** Календарь месяца: дни цветом уровня, итоги месяца и записи выбранного дня. */
export const useWorkCalendarStore = defineStore('workCalendar', {
  state: (): State => ({ month: monthOf(today.value), selectedDate: today.value }),

  getters: {
    cells(state): WorkCalendarCell[] {
      const entries = useWorkEntryStore()
      const settings = useWorkSettingsStore()
      return monthGridDates(state.month).map((date) => {
        const minutes = entries.minutesOn(date)
        return {
          date,
          day: Number(date.slice(8)),
          inMonth: monthOf(date) === state.month,
          minutes,
          level: settings.levelFor(minutes),
          isToday: date === today.value,
          isFuture: date > today.value,
        }
      })
    },

    summary(state): WorkRangeSummary {
      const first = `${state.month}-01`
      const last = addDays(`${addMonths(state.month, 1)}-01`, -1)
      return useWorkEntryStore().summarize(first, last)
    },

    isCurrentMonth: (state): boolean => state.month === monthOf(today.value),

    selectedMinutes: (state): number => useWorkEntryStore().minutesOn(state.selectedDate),

    selectedLevel(): WorkLevel {
      return useWorkSettingsStore().levelFor(this.selectedMinutes)
    },

    selectedEntries: (state): WorkCalendarEntry[] => {
      const entries = useWorkEntryStore()
      const projects = useWorkProjectStore()
      return entries.entriesOn(state.selectedDate).map((entry) => ({
        id: entry.id,
        projectName: projects.nameOf(entry.projectId),
        colorToken: projects.colorTokenOf(entry.projectId),
        minutes: entry.minutes,
        note: entry.note,
        pending: entries.isPendingEntry(entry.id),
      }))
    },
  },

  actions: {
    shiftMonth(count: number) {
      this.month = addMonths(this.month, count)
    },

    goToToday() {
      this.month = monthOf(today.value)
      this.selectedDate = today.value
    },

    select(date: string) {
      this.selectedDate = date
      // Тап по хвосту соседнего месяца — перелистываем на него.
      if (monthOf(date) !== this.month) this.month = monthOf(date)
    },

    remove(id: string) {
      useWorkEntryStore().remove(id)
    },
  },
})
