import { defineStore } from 'pinia'
import { useWorkEntryStore } from '@/entities/WorkEntry'
import { useWorkProjectStore } from '@/entities/WorkProject'
import { useWorkSettingsStore } from '@/entities/WorkSettings'
import type { WorkHistoryDay } from './types'

/** Сколько дней показывать, пока не нажали «Показать все» и не задали период. */
export const WORK_HISTORY_DEFAULT_DAYS = 14

interface State {
  filterFrom: string
  filterTo: string
  expanded: boolean
}

/** История записей по дням, свежие сверху. */
export const useWorkHistoryStore = defineStore('workHistory', {
  state: (): State => ({ filterFrom: '', filterTo: '', expanded: false }),

  getters: {
    isFiltered: (state): boolean => state.filterFrom !== '' || state.filterTo !== '',

    allDays: (): WorkHistoryDay[] => {
      const entries = useWorkEntryStore()
      const projects = useWorkProjectStore()
      const settings = useWorkSettingsStore()
      return entries.daysDesc.map((day) => ({
        date: day.date,
        minutes: day.minutes,
        level: settings.levelFor(day.minutes),
        entries: day.entries.map((entry) => ({
          id: entry.id,
          projectName: projects.nameOf(entry.projectId),
          colorToken: projects.colorTokenOf(entry.projectId),
          minutes: entry.minutes,
          note: entry.note,
          pending: entries.isPendingEntry(entry.id),
        })),
      }))
    },

    visibleDays(state): WorkHistoryDay[] {
      if (this.isFiltered) {
        return this.allDays.filter(
          (day) =>
            (state.filterFrom === '' || day.date >= state.filterFrom) &&
            (state.filterTo === '' || day.date <= state.filterTo),
        )
      }
      return state.expanded ? this.allDays : this.allDays.slice(0, WORK_HISTORY_DEFAULT_DAYS)
    },
  },

  actions: {
    remove(id: string) {
      useWorkEntryStore().remove(id)
    },
  },
})
