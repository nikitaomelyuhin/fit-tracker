import { defineStore } from 'pinia'
import { useWorkEntryStore } from '@/entities/WorkEntry'
import { useWorkProjectStore } from '@/entities/WorkProject'
import { useWorkSettingsStore, type NextWorkLevel } from '@/entities/WorkSettings'
import { WORK_LEVEL_META } from '@/shared/config/work'
import { formatHours } from '@/shared/lib/duration'
import { today } from '@/shared/lib/today'
import type { WorkLevel } from '@/shared/types/work'
import type { WorkEntryView, WorkLevelStreak, WorkScaleTick } from './types'

/** Рабочий день на экране «Сегодня»: сколько набрано, уровень, до чего осталось, стрик. */
export const useWorkTodayStore = defineStore('workToday', {
  getters: {
    minutes: (): number => useWorkEntryStore().minutesOn(today.value),

    level(): WorkLevel {
      return useWorkSettingsStore().levelFor(this.minutes)
    },

    next(): NextWorkLevel | null {
      return useWorkSettingsStore().nextLevelFor(this.minutes)
    },

    /** Заполненность полоски дня: доля от порога «топ», не больше 100%. */
    progressPercent(): number {
      const top = useWorkSettingsStore().thresholds.top
      return Math.min(100, Math.round((this.minutes / top) * 100))
    },

    /** Отметки порогов на полоске (топ — её правый край, отдельно не рисуем). */
    ticks: (): WorkScaleTick[] => {
      const thresholds = useWorkSettingsStore().thresholds
      return (['min', 'good', 'great'] as const).map((key) => ({
        key,
        hoursLabel: `${formatHours(thresholds[key])} ч`,
        percent: Math.round((thresholds[key] / thresholds.top) * 100),
      }))
    },

    topLabel: (): string => `${formatHours(useWorkSettingsStore().thresholds.top)} ч`,

    /** Заливка полоски — цветом текущего уровня. */
    levelToken(): string {
      return WORK_LEVEL_META[this.level].token
    },

    streak: (): number => useWorkEntryStore().currentStreak,
    bestStreak: (): number => useWorkEntryStore().bestStreak,
    streakNeedsToday: (): boolean => useWorkEntryStore().streakNeedsToday,

    /** Стрики на «хорошо», «отлично» и «топ» — по порогам текущей шкалы дня. */
    levelStreaks: (): WorkLevelStreak[] => {
      const entries = useWorkEntryStore()
      const thresholds = useWorkSettingsStore().thresholds
      return (['good', 'great', 'top'] as const).map((level) => ({
        level,
        ...entries.streakAtLeast(thresholds[level]),
      }))
    },

    entries: (): WorkEntryView[] => {
      const entries = useWorkEntryStore()
      const projects = useWorkProjectStore()
      return entries.entriesOn(today.value).map((entry) => ({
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
    remove(id: string) {
      useWorkEntryStore().remove(id)
    },
  },
})
