import { defineStore } from 'pinia'
import { supabase } from '@/shared/supabase'
import { fetchAllPages } from '@/shared/lib/fetchAllPages'
import { deleteWithUndo } from '@/shared/lib/toast'
import { readCache, writeCache } from '@/shared/lib/offlineCache'
import { isOfflineError } from '@/shared/lib/network'
import { addDays, datesInRange, weekdayShort } from '@/shared/lib/date'
import { today } from '@/shared/lib/today'
import { useWorkSettingsStore } from '@/entities/WorkSettings'
import { mapWorkEntry } from '../helpers/mapWorkEntry'
import { bestWorkStreak, currentWorkStreak } from '../helpers/streak'
import { summarizeDays } from '../helpers/summarizeDays'
import type { WorkStripDay } from '@/shared/types/work'
import type {
  WorkDay,
  WorkEntry,
  WorkEntryInput,
  WorkEntryRow,
  WorkProjectTotal,
  WorkRangeSummary,
  WorkStreak,
} from './types'

const QUEUE_KEY = 'work-queue'

/** Запись, сохранённая без сети. id выдан на клиенте — повторная отправка не создаст дубль. */
type QueuedEntry = WorkEntryInput & { id: string }

interface State {
  items: WorkEntry[]
  /** Записи, сохранённые без сети и ещё не отправленные — живут и в localStorage. */
  queue: QueuedEntry[]
  loading: boolean
  error: string | null
}

function toRow(entry: QueuedEntry) {
  return { id: entry.id, date: entry.date, project_id: entry.projectId, minutes: entry.minutes, note: entry.note }
}

function toLocalEntry(entry: QueuedEntry): WorkEntry {
  const { id, date, projectId, minutes, note } = entry
  return { id, date, projectId, minutes, note }
}

/** Рабочие часы: записи по дням и проектам, суммы, стрик. */
export const useWorkEntryStore = defineStore('workEntry', {
  state: (): State => ({
    items: [],
    queue: readCache<QueuedEntry[]>(QUEUE_KEY) ?? [],
    loading: false,
    error: null,
  }),

  getters: {
    /** Запись сохранена без сети и ещё не отправлена. */
    isPendingEntry(): (id: string) => boolean {
      return (id) => this.queue.some((entry) => entry.id === id)
    },

    /** Сумма минут по каждой дате, где что-то записано. */
    minutesByDate: (state): Record<string, number> => {
      const totals: Record<string, number> = {}
      for (const entry of state.items) totals[entry.date] = (totals[entry.date] ?? 0) + entry.minutes
      return totals
    },

    /** Дни с записями, свежие сверху. */
    daysDesc: (state): WorkDay[] => {
      const byDate = new Map<string, WorkEntry[]>()
      for (const entry of state.items) {
        const entries = byDate.get(entry.date) ?? []
        entries.push(entry)
        byDate.set(entry.date, entries)
      }
      return [...byDate.entries()]
        .sort((a, b) => (a[0] < b[0] ? 1 : -1))
        .map(([date, entries]) => ({
          date,
          entries,
          minutes: entries.reduce((sum, entry) => sum + entry.minutes, 0),
        }))
    },

    minutesOn(): (date: string) => number {
      return (date) => this.minutesByDate[date] ?? 0
    },

    entriesOn(): (date: string) => WorkEntry[] {
      return (date) => this.items.filter((entry) => entry.date === date)
    },

    /** Даты, где записано больше нуля, — на них держится стрик. */
    activeDates(): string[] {
      return Object.keys(this.minutesByDate).filter((date) => this.minutesByDate[date] > 0)
    },

    currentStreak(): number {
      return currentWorkStreak(this.activeDates, today.value)
    },

    bestStreak(): number {
      return bestWorkStreak(this.activeDates, today.value)
    },

    /**
     * Стрик по дням, где набрано не меньше minMinutes (стрик на «хорошо», «отлично», «топ»).
     * Сегодня, пока не добрал до порога, серию не рвёт — как и обычный стрик.
     */
    streakAtLeast(): (minMinutes: number) => WorkStreak {
      return (minMinutes) => {
        const dates = Object.keys(this.minutesByDate).filter((date) => this.minutesByDate[date] >= minMinutes)
        return { current: currentWorkStreak(dates, today.value), best: bestWorkStreak(dates, today.value) }
      }
    },

    /** За сегодня пусто, а стрик есть — его ещё можно продолжить (и потерять). */
    streakNeedsToday(): boolean {
      return this.currentStreak > 0 && !this.minutesByDate[today.value]
    },

    /** Сводка по периоду [from, to] по текущей шкале дня. */
    summarize(): (from: string, to: string) => WorkRangeSummary {
      return (from, to) =>
        summarizeDays(this.minutesByDate, datesInRange(from, to), useWorkSettingsStore().thresholds, today.value)
    },

    /** Семь дней недели с понедельника: часы и уровень — для полоски недели. */
    weekDays(): (monday: string) => WorkStripDay[] {
      return (monday) => {
        const settings = useWorkSettingsStore()
        return datesInRange(monday, addDays(monday, 6)).map((date) => {
          const minutes = this.minutesOn(date)
          return {
            date,
            weekday: weekdayShort(date),
            minutes,
            level: settings.levelFor(minutes),
            isToday: date === today.value,
            isFuture: date > today.value,
          }
        })
      }
    },

    /** Минуты по проектам за период [from, to], от большего к меньшему. */
    projectTotals(): (from: string, to: string) => WorkProjectTotal[] {
      return (from, to) => {
        const totals = new Map<string | null, number>()
        for (const entry of this.items) {
          if (entry.date < from || entry.date > to) continue
          totals.set(entry.projectId, (totals.get(entry.projectId) ?? 0) + entry.minutes)
        }
        return [...totals.entries()]
          .map(([projectId, minutes]) => ({ projectId, minutes }))
          .sort((a, b) => b.minutes - a.minutes)
      }
    },

    /** Всего минут по проекту за всё время. */
    totalForProject(): (projectId: string) => number {
      return (projectId) =>
        this.items.reduce((sum, entry) => (entry.projectId === projectId ? sum + entry.minutes : sum), 0)
    },

    /** Проект последней записи — его удобно предложить в форме по умолчанию. */
    lastProjectId: (state): string | null => {
      let latest: WorkEntry | null = null
      for (const entry of state.items) if (!latest || entry.date >= latest.date) latest = entry
      return latest?.projectId ?? null
    },
  },

  actions: {
    async load() {
      this.loading = true
      this.error = null
      // Записей бывает несколько в день — за год-два их станет больше 1000, а Supabase обрезает по 1000.
      // id в конце сортировки — чтобы строки на стыке страниц не задваивались и не терялись.
      const { data, error } = await fetchAllPages<WorkEntryRow>((from, to) =>
        supabase
          .from('work_entries')
          .select('id, date, project_id, minutes, note')
          .order('date', { ascending: false })
          .order('created_at', { ascending: true })
          .order('id', { ascending: true })
          .range(from, to),
      )
      if (error) this.error = error.message
      else {
        this.items = (data ?? []).map(mapWorkEntry)
        // Неотправленное поверх серверного — иначе после загрузки пропало бы из истории.
        for (const entry of this.queue) {
          if (!this.items.some((item) => item.id === entry.id)) this.items.push(toLocalEntry(entry))
        }
      }
      this.loading = false
    },

    persistQueue() {
      writeCache(QUEUE_KEY, this.queue)
    },

    /** Отправить записи, сохранённые без сети (одним запросом). На сетевой ошибке ждёт следующей попытки. */
    async flushQueue(): Promise<void> {
      if (!this.queue.length) return
      const { data, error } = await supabase
        .from('work_entries')
        .upsert(this.queue.map(toRow), { onConflict: 'id' })
        .select('id, date, project_id, minutes, note')
      if (error) {
        if (!isOfflineError(error.message)) this.error = error.message
        return
      }
      this.queue = []
      this.persistQueue()
      for (const saved of (data as WorkEntryRow[]).map(mapWorkEntry)) {
        const index = this.items.findIndex((item) => item.id === saved.id)
        if (index >= 0) this.items[index] = saved
        else this.items.push(saved)
      }
    },

    /**
     * Записать часы. Без сети — в очередь на телефоне (уйдёт, когда появится интернет).
     * id задаём на клиенте и пишем upsert'ом по нему: если запрос дошёл, а ответ
     * потерялся, повторная отправка не создаст дубль.
     */
    async add(input: WorkEntryInput): Promise<boolean> {
      this.error = null
      const entry: QueuedEntry = { ...input, id: crypto.randomUUID() }

      const queueLocally = () => {
        this.queue.push(entry)
        this.persistQueue()
        this.items.push(toLocalEntry(entry))
        return true
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return queueLocally()

      const { data, error } = await supabase
        .from('work_entries')
        .upsert(toRow(entry), { onConflict: 'id' })
        .select('id, date, project_id, minutes, note')
        .single()

      if (error) {
        if (isOfflineError(error.message)) return queueLocally()
        this.error = error.message
        return false
      }
      this.items.push(mapWorkEntry(data as WorkEntryRow))
      return true
    },

    /** Удалить с возможностью отмены: сразу пропадает, на сервере удаляется через 5 с. */
    remove(id: string) {
      const item = this.items.find((entry) => entry.id === id)
      if (!item) return
      const queued = this.queue.find((entry) => entry.id === id)
      deleteWithUndo({
        text: 'Запись часов удалена',
        apply: () => {
          this.items = this.items.filter((entry) => entry.id !== id)
          this.queue = this.queue.filter((entry) => entry.id !== id)
          this.persistQueue()
        },
        revert: () => {
          if (!this.items.some((entry) => entry.id === id)) this.items.push(item)
          if (queued && !this.queue.some((entry) => entry.id === id)) this.queue.push(queued)
          this.persistQueue()
        },
        commit: async () => {
          // Не отправленная запись есть только на телефоне — на сервере удалять нечего.
          if (queued) return true
          const { error } = await supabase.from('work_entries').delete().eq('id', id)
          if (error) this.error = error.message
          return !error
        },
      })
    },
  },
})
