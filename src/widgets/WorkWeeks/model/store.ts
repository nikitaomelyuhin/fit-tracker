import { defineStore } from 'pinia'
import { useWorkEntryStore } from '@/entities/WorkEntry'
import { useWorkProjectStore } from '@/entities/WorkProject'
import { WORK_LEVELS } from '@/shared/config/work'
import { addDays, formatWeekRange, mondayOf, weekdayShort } from '@/shared/lib/date'
import { today } from '@/shared/lib/today'
import { groupByWeek, weekDelta } from '../helpers/weeks'
import type {
  WorkWeekBucket,
  WorkWeekDelta,
  WorkWeekLegendItem,
  WorkWeekProject,
  WorkWeekReview,
  WorkWeekRow,
  WorkWeekSegment,
} from './types'

/**
 * Неделя равна рекорду, если совпадает с ним до десятой часа (6 минут) — так, как
 * часы и показаны: две недели по «21,8 ч» обе рекордные, а не одна из них.
 */
function sameAsShown(minutes: number, best: number): boolean {
  return best > 0 && Math.round(minutes / 6) === Math.round(best / 6)
}

/** Сколько недель в списке сразу и сколько добавляет «Показать ещё». */
export const WORK_WEEKS_PAGE = 8

interface State {
  /** Разбираемая неделя — её понедельник. */
  weekStart: string
  /** Сколько недель показано в списке. */
  shown: number
}

/**
 * Проекты в полоске — в порядке закреплённых цветов, «без проекта» последним:
 * тогда сегмент проекта стоит на одном месте во всех неделях.
 */
function byColorOrder<T extends { projectId: string | null; name: string }>(a: T, b: T): number {
  const projects = useWorkProjectStore()
  const rank = (id: string | null) => (id == null ? Number.MAX_SAFE_INTEGER : (projects.byId(id)?.color ?? 99))
  return rank(a.projectId) - rank(b.projectId) || a.name.localeCompare(b.name, 'ru')
}

/** Итоги по неделям пн → вс: разбор выбранной недели и список всех недель. */
export const useWorkWeeksStore = defineStore('workWeeks', {
  state: (): State => ({ weekStart: mondayOf(today.value), shown: WORK_WEEKS_PAGE }),

  getters: {
    currentWeekStart: (): string => mondayOf(today.value),

    buckets: (): Map<string, WorkWeekBucket> => groupByWeek(useWorkEntryStore().items),

    /** Неделя самой ранней записи — дальше назад листать некуда. */
    firstWeekStart(): string {
      let first = this.currentWeekStart
      for (const monday of this.buckets.keys()) if (monday < first) first = monday
      return first
    },

    /** Все недели от текущей назад до первой записи, свежие сверху. Пустые недели тоже здесь — нулём. */
    weekStarts(): string[] {
      const weeks: string[] = []
      for (let monday = this.currentWeekStart; monday >= this.firstWeekStart; monday = addDays(monday, -7)) {
        weeks.push(monday)
      }
      return weeks
    },

    totalOf(): (monday: string) => number {
      return (monday) => this.buckets.get(monday)?.totalMinutes ?? 0
    },

    /** Больше всего часов за неделю; 0, пока недель с часами меньше двух — рекорду не с чем спорить. */
    bestTotal(): number {
      let best = 0
      let weeksWithHours = 0
      for (const bucket of this.buckets.values()) {
        if (bucket.totalMinutes <= 0) continue
        weeksWithHours++
        best = Math.max(best, bucket.totalMinutes)
      }
      return weeksWithHours >= 2 ? best : 0
    },

    /**
     * Изменение к прошлой неделе. Текущая сравнивается с тем же отрезком прошлой
     * (пн → сегодняшний день недели), иначе в понедельник всегда был бы «минус».
     * Первой неделе сравнивать не с чем.
     */
    deltaOf(): (monday: string) => WorkWeekDelta | null {
      return (monday) => {
        if (monday <= this.firstWeekStart) return null
        const previous = addDays(monday, -7)
        if (monday !== this.currentWeekStart) return weekDelta(this.totalOf(monday), this.totalOf(previous))
        const sameDay = addDays(today.value, -7)
        const previousPart = useWorkEntryStore().summarize(previous, sameDay).totalMinutes
        return weekDelta(this.totalOf(monday), previousPart)
      }
    },

    rows(state): WorkWeekRow[] {
      const entries = useWorkEntryStore()
      const projects = useWorkProjectStore()
      const weeks = this.weekStarts.slice(0, state.shown)
      const longest = Math.max(1, ...weeks.map((monday) => this.totalOf(monday)))

      return weeks.map((monday) => {
        const total = this.totalOf(monday)
        const segments: WorkWeekSegment[] = [...(this.buckets.get(monday)?.byProject ?? [])]
          .map(([projectId, minutes]) => ({
            projectId,
            name: projects.nameOf(projectId),
            colorToken: projects.colorTokenOf(projectId),
            minutes,
            width: (minutes / longest) * 100,
          }))
          .sort(byColorOrder)
        return {
          weekStart: monday,
          label: formatWeekRange(monday, today.value),
          isCurrent: monday === this.currentWeekStart,
          isBest: sameAsShown(total, this.bestTotal),
          totalMinutes: total,
          activeDays: entries.summarize(monday, addDays(monday, 6)).activeDays,
          segments,
          delta: this.deltaOf(monday),
        }
      })
    },

    hasMore(state): boolean {
      return this.weekStarts.length > state.shown
    },

    /** Средняя полная неделя (текущая не в счёт) — от недели первой записи. */
    averageWeek(): { minutes: number; weeks: number } | null {
      const full = this.weekStarts.filter((monday) => monday !== this.currentWeekStart)
      if (!full.length) return null
      const sum = full.reduce((acc, monday) => acc + this.totalOf(monday), 0)
      return { minutes: Math.round(sum / full.length), weeks: full.length }
    },

    /** Проекты, что есть в показанных неделях, — легенда к полоскам. */
    legend(): WorkWeekLegendItem[] {
      const seen = new Map<string | null, WorkWeekLegendItem>()
      for (const row of this.rows) {
        for (const { projectId, name, colorToken } of row.segments) seen.set(projectId, { projectId, name, colorToken })
      }
      return [...seen.values()].sort(byColorOrder)
    },

    review(state): WorkWeekReview {
      const entries = useWorkEntryStore()
      const projects = useWorkProjectStore()
      const monday = state.weekStart
      const sunday = addDays(monday, 6)
      const summary = entries.summarize(monday, sunday)
      const days = entries.weekDays(monday)
      const isCurrent = monday === this.currentWeekStart
      const daysSoFar = days.filter((day) => !day.isFuture).length
      const total = summary.totalMinutes

      let bestDay: WorkWeekReview['bestDay'] = null
      for (const day of days) {
        if (day.minutes > 0 && (!bestDay || day.minutes > bestDay.minutes)) {
          bestDay = { weekday: day.weekday, minutes: day.minutes }
        }
      }

      const projectList: WorkWeekProject[] = entries.projectTotals(monday, sunday).map((item) => ({
        projectId: item.projectId,
        name: projects.nameOf(item.projectId),
        colorToken: projects.colorTokenOf(item.projectId),
        minutes: item.minutes,
        percent: total ? Math.round((item.minutes / total) * 100) : 0,
      }))

      const levels = [...WORK_LEVELS]
        .reverse()
        .map((level) => ({ level, days: days.filter((day) => day.minutes > 0 && day.level === level).length }))
        .filter((item) => item.days > 0)

      const delta = this.deltaOf(monday)
      let deltaText = ''
      if (delta) {
        deltaText = delta.tone === 'flat' ? 'как на прошлой' : `${delta.text} к прошлой`
        if (isCurrent && daysSoFar < 7) deltaText += ` (${weekdayShort(monday)}–${weekdayShort(today.value)})`
      }

      return {
        weekStart: monday,
        title: formatWeekRange(monday, today.value),
        isCurrent,
        totalMinutes: total,
        activeDays: summary.activeDays,
        daysSoFar,
        averagePerActiveDay: summary.activeDays ? Math.round(total / summary.activeDays) : 0,
        bestDay,
        delta,
        deltaText,
        days,
        levels,
        projects: projectList,
        isRecord: sameAsShown(total, this.bestTotal),
      }
    },

    canGoBack(state): boolean {
      return state.weekStart > this.firstWeekStart
    },

    canGoForward(state): boolean {
      return state.weekStart < this.currentWeekStart
    },
  },

  actions: {
    shiftWeek(step: 1 | -1) {
      const next = addDays(this.weekStart, 7 * step)
      if (next < this.firstWeekStart || next > this.currentWeekStart) return
      this.weekStart = next
    },

    goToCurrent() {
      this.weekStart = this.currentWeekStart
    },

    select(monday: string) {
      this.weekStart = monday
    },

    showMore() {
      this.shown += WORK_WEEKS_PAGE
    },
  },
})
