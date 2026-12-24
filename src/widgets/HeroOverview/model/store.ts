import { defineStore } from 'pinia'
import { useCheatDayStore } from '@/entities/CheatDay'
import { useDiaryEntryStore } from '@/entities/DiaryEntry'
import { useExerciseStore } from '@/entities/Exercise'
import { heroFigureLook, heroLook, heroSnapshot, historyStart, type HeroLook, type HeroSnapshot, type HeroSource } from '@/entities/Hero'
import { useLifeValueStore } from '@/entities/LifeValue'
import { bodyFatEstimator, useWeightLogStore } from '@/entities/WeightLog'
import { useWorkEntryStore } from '@/entities/WorkEntry'
import { useWorkSettingsStore } from '@/entities/WorkSettings'
import { useWorkoutStore } from '@/entities/Workout'
import { exerciseCategoryLabel } from '@/shared/config/exercises'
import { addDays, daysBetween, formatHuman, formatLongWithWeekday } from '@/shared/lib/date'
import { formatDuration } from '@/shared/lib/duration'
import { today } from '@/shared/lib/today'
import { neighbour, periodOf, periodsFor } from '../helpers/periods'
import { statRows } from '../helpers/statRows'
import type { HeroPeriod, HeroStatRow, HeroStep, HeroView } from './types'

interface State {
  /** null — сегодня: после полуночи медведь сам переедет на новый день. */
  picked: string | null
  /** С чем сравниваем и куда возвращает кнопка; null — самое начало. */
  other: string | null
  step: HeroStep
  view: HeroView
  /** Ползунок сейчас тянут: дата сравнения — та, с которой начали. */
  scrubbing: boolean
}

/** Герой: медведь из данных приложения на любую дату. */
export const useHeroOverviewStore = defineStore('heroOverview', {
  state: (): State => ({ picked: null, other: null, step: 'week', view: 'day', scrubbing: false }),

  getters: {
    source: (): HeroSource => {
      const categories = new Map(useExerciseStore().items.map((item) => [item.name, item.category]))
      const cheat = useCheatDayStore()
      const life = useLifeValueStore()
      return {
        today: today.value,
        weights: useWeightLogStore().byDateAsc.map(({ date, weight }) => ({ date, weight })),
        bodyFatAt: bodyFatEstimator(),
        workouts: [...useWorkoutStore().items]
          .sort((a, b) => a.date.localeCompare(b.date) || (a.position ?? Infinity) - (b.position ?? Infinity) || 0)
          .map(({ date, exercise, weight, sets, reps }) => ({
            date,
            exercise,
            weight,
            sets,
            reps,
            category: categories.get(exercise) ?? 'other',
          })),
        diaryDates: new Set(useDiaryEntryStore().items.map((item) => item.date)),
        cheatDates: new Set(cheat.items.map((item) => item.date)),
        workMinutes: useWorkEntryStore().minutesByDate,
        thresholds: useWorkSettingsStore().thresholds,
        lifeHistory: life.history,
        lifeNow: life.valueMap,
      }
    },

    /** Состояние на дату с памятью: перетыкание туда-обратно ничего не пересчитывает. */
    snapshotAt(): (date: string) => HeroSnapshot {
      const source = this.source
      const memory = new Map<string, HeroSnapshot>()
      return (date) => {
        const known = memory.get(date)
        if (known) return known
        const snapshot = heroSnapshot(source, date)
        memory.set(date, snapshot)
        return snapshot
      }
    },

    start(): string {
      return historyStart(this.source)
    },
    date(): string {
      return this.picked ?? today.value
    },
    otherDate(): string {
      return this.other ?? this.start
    },
    snapshot(): HeroSnapshot {
      return this.snapshotAt(this.date)
    },

    look(): HeroLook {
      return this.view === 'body' ? heroFigureLook(this.snapshot) : heroLook(this.snapshot, this.source.thresholds.top)
    },

    title(): string {
      const text = this.date === today.value ? `Сегодня, ${formatHuman(this.date)}` : formatLongWithWeekday(this.date)
      return text.charAt(0).toUpperCase() + text.slice(1)
    },

    /** Что было в этот день — фактами. */
    events(): string[] {
      const { trained, workMinutesOnDay, isCheat, isWeightRecord, isStrengthRecord } = this.snapshot
      const result: string[] = []
      if (trained.length) result.push(`Зал: ${trained.map((item) => exerciseCategoryLabel(item).toLowerCase()).join(', ')}`)
      if (workMinutesOnDay > 0) result.push(`Работа: ${formatDuration(workMinutesOnDay)}`)
      if (isCheat) result.push('Читмил')
      if (isStrengthRecord) result.push('Рекорд в зале')
      if (isWeightRecord) result.push('Новый минимум веса')
      return result
    },

    rows(): HeroStatRow[] {
      return statRows(this.snapshot, this.otherDate === this.date ? null : this.snapshotAt(this.otherDate))
    },

    period(): HeroPeriod {
      return periodOf(this.step, this.date, this.start, today.value)
    },
    periods(): HeroPeriod[] {
      return periodsFor(this.step, this.date, this.start, today.value)
    },
    earlier(): HeroPeriod | null {
      return neighbour(this.step, this.date, -1, this.start, today.value)
    },
    later(): HeroPeriod | null {
      return neighbour(this.step, this.date, 1, this.start, today.value)
    },

    /** Ползунок: номер дня от начала истории. */
    dayIndex(): number {
      return daysBetween(this.start, this.date)
    },
    lastDayIndex(): number {
      return daysBetween(this.start, today.value)
    },
  },

  actions: {
    show(date: string) {
      this.picked = date >= today.value ? null : date
    },

    /** Выбрать дату; прежняя становится датой сравнения. */
    pick(date: string) {
      if (date === this.date) return
      this.other = this.date
      this.show(date)
    },

    scrubTo(dayIndex: number) {
      if (!this.scrubbing) {
        this.scrubbing = true
        this.other = this.date
      }
      this.show(addDays(this.start, dayIndex))
    },

    endScrub() {
      this.scrubbing = false
    },

    /** Туда-обратно между двумя датами. */
    swap() {
      this.pick(this.otherDate)
    },
  },
})
