import { defineStore } from 'pinia'
import { supabase } from '@/shared/supabase'
import { fetchAllPages } from '@/shared/lib/fetchAllPages'
import { readCache, writeCache } from '@/shared/lib/offlineCache'
import { isOfflineError } from '@/shared/lib/network'
import { deleteWithUndo } from '@/shared/lib/toast'
import { addDays, currentWeekStartISO, daysBetween, weekStartFor, todayISO } from '@/shared/lib/date'
import { computeCleanStart, comparePaceWithPlan } from '@/shared/lib/pace'
import type { CleanStart, PaceVsPlan } from '@/shared/lib/pace'
import { classifyDayDelta } from '@/shared/lib/dayDelta'
import { DAILY_KCAL_TARGET } from '@/shared/config/pace'
import { WEIGHT_GOAL_KG } from '@/shared/config/goals'
import { mapWeightLog } from '../helpers/mapWeightLog'
import type { WeeklyAverage, WeightLog, WeightLogInput, WeightLogRow } from './types'

const QUEUE_KEY = 'weight-queue'
/** Префикс id у записей, сохранённых без сети и ещё не отправленных. */
const LOCAL_ID_PREFIX = 'local-'

interface State {
  items: WeightLog[]
  /** Взвешивания, сохранённые без сети (одно на дату) — живут и в localStorage. */
  queue: WeightLogInput[]
  loading: boolean
  error: string | null
}

function toRow(input: WeightLogInput) {
  return { date: input.date, weight: input.weight, body_fat: input.bodyFat, note: input.note }
}

export const useWeightLogStore = defineStore('weightLog', {
  state: (): State => ({
    items: [],
    queue: readCache<WeightLogInput[]>(QUEUE_KEY) ?? [],
    loading: false,
    error: null,
  }),

  getters: {
    /** Взвешивание на эту дату сохранено без сети и ещё не отправлено. */
    isPendingDate(): (date: string) => boolean {
      return (date) => this.queue.some((item) => item.date === date)
    },

    byDateAsc: (state): WeightLog[] =>
      [...state.items].sort((a, b) => (a.date > b.date ? 1 : -1)),
    byDateDesc: (state): WeightLog[] =>
      [...state.items].sort((a, b) => (a.date < b.date ? 1 : -1)),
    latest(): WeightLog | null {
      return this.byDateDesc[0] ?? null
    },

    /** Недельные средние по возрастанию, с разницей к прошлой неделе. */
    weeklyAverages(): WeeklyAverage[] {
      const buckets = new Map<string, { total: number; count: number }>()
      for (const row of this.byDateAsc) {
        const key = weekStartFor(row.date)
        const bucket = buckets.get(key) ?? { total: 0, count: 0 }
        bucket.total += row.weight
        bucket.count += 1
        buckets.set(key, bucket)
      }

      const weeks = [...buckets.entries()]
        .sort((a, b) => (a[0] > b[0] ? 1 : -1))
        .map(([weekStart, bucket]) => ({
          weekStart,
          averageKg: Math.round((bucket.total / bucket.count) * 10) / 10,
          entries: bucket.count,
        }))

      return weeks.map((week, index) => {
        const previous = index > 0 ? weeks[index - 1] : null
        const deltaKg = previous ? Math.round((week.averageKg - previous.averageKg) * 10) / 10 : null
        return {
          weekStart: week.weekStart,
          averageKg: week.averageKg,
          entries: week.entries,
          deltaKg,
          gapWeeks: previous
            ? Math.round(
                (new Date(week.weekStart).getTime() - new Date(previous.weekStart).getTime()) /
                  (7 * 24 * 3600 * 1000),
              )
            : null,
        }
      })
    },

    /** Средний вес за текущую неделю (среда → вторник). */
    currentWeekAverage(): number | null {
      const start = currentWeekStartISO()
      const week = this.items.filter((item) => item.date >= start)
      if (!week.length) return null
      const sum = week.reduce((acc, item) => acc + item.weight, 0)
      return Math.round((sum / week.length) * 10) / 10
    },

    /**
     * Дата, которую представляет smoothedWeight: середина взвешиваний, из которых он посчитан.
     * Недельное среднее «живёт» в середине недели, а не сегодня — с планом сравниваем на эту дату.
     */
    smoothedWeightDate(): string | null {
      const weekStart = this.currentWeekAverage != null ? currentWeekStartISO() : this.latestWeek?.weekStart
      const dates = weekStart
        ? this.items.filter((item) => weekStartFor(item.date) === weekStart).map((item) => item.date).sort()
        : []
      if (!dates.length) return this.latest?.date ?? null
      const meanOffset = dates.reduce((sum, date) => sum + daysBetween(dates[0], date), 0) / dates.length
      return addDays(dates[0], Math.round(meanOffset))
    },

    /** Последняя неделя, в которой есть взвешивания. */
    latestWeek(): WeeklyAverage | null {
      const weeks = this.weeklyAverages
      return weeks.length ? weeks[weeks.length - 1] : null
    },

    /** Предыдущая неделя с данными (может быть не строго прошлой календарной). */
    previousWeek(): WeeklyAverage | null {
      const weeks = this.weeklyAverages
      return weeks.length > 1 ? weeks[weeks.length - 2] : null
    },

    /** Сдвиг недельного среднего к прошлой неделе (кг): <0 — снижение. */
    weekOverWeekDeltaKg(): number | null {
      return this.latestWeek?.deltaKg ?? null
    },

    /** Сглаженный текущий вес: недельное среднее вместо одного взвешивания. */
    smoothedWeight(): number | null {
      return this.currentWeekAverage ?? this.latestWeek?.averageKg ?? this.latest?.weight ?? null
    },

    /** Для каждой точки byDateAsc — средний вес её недели (для линии на графике). */
    weeklyAverageByDateAsc(): number[] {
      const byWeek = new Map(this.weeklyAverages.map((week) => [week.weekStart, week.averageKg]))
      return this.byDateAsc.map((row) => byWeek.get(weekStartFor(row.date))!)
    },

    /** Точка отсчёта без стартового слива воды — база для темпа и прогнозов. */
    cleanStart(): CleanStart | null {
      return computeCleanStart(
        this.byDateAsc.map((row) => ({ date: row.date, weight: row.weight })),
        this.smoothedWeight,
      )
    },

    /**
     * Стартовый вес без воды: первое взвешивание минус вода/гликоген, ушедшие в окне
     * адаптации. От него честнее считать «сброшено», чем от отёчного первого замера.
     * Пока окно адаптации не закрыто (вода не оценена) — равен первому взвешиванию.
     */
    dryStartWeight(): number | null {
      const start = this.cleanStart
      if (!start) return null
      return Math.round((start.startWeight - start.waterDropKg) * 10) / 10
    },

    /** Темп по жиру (кг/нед, положительный = снижение), без стартовой воды. */
    cleanRatePerWeek(): number | null {
      return this.cleanStart?.ratePerWeek ?? null
    },

    /**
     * Факт против плана: план отсчитывается от «чистой» точки, не от первого взвешивания.
     * Принимает необязательное переопределение ккал/день (реальное среднее из дневника
     * питания, когда его достаточно) — по умолчанию статичная цель из конфига.
     */
    paceVsPlan(): (dailyKcalOverride?: number) => PaceVsPlan | null {
      return (dailyKcalOverride?: number) => {
        const start = this.cleanStart
        if (!start) return null
        return comparePaceWithPlan({
          cleanStart: start,
          currentWeight: this.smoothedWeight,
          currentWeightDate: this.smoothedWeightDate ?? undefined,
          today: todayISO(),
          goalWeight: WEIGHT_GOAL_KG,
          dailyKcal: dailyKcalOverride ?? DAILY_KCAL_TARGET,
        })
      }
    },

    /** Взвешивания после окна адаптации — на них считается тренд. */
    cleanEntries(): WeightLog[] {
      const from = this.cleanStart?.baselineDate
      if (!from) return this.byDateAsc
      return this.byDateAsc.filter((row) => row.date >= from)
    },

    /**
     * Классификация каждой записи по дневной дельте — основа для ПП-стрика:
     * «чёрная зона» (delta ≥ 0.7) его рвёт.
     * Если пропустил день(-и), дельта делится на число прошедших дней — иначе
     * накопленное за пропуск изменение сравнивалось бы с порогами для одного дня
     * и могло несправедливо порвать стрик на ровном месте.
     */
    dailyDeltaClasses(): ReturnType<typeof classifyDayDelta>[] {
      const items = this.byDateAsc
      return items.map((item, index) => {
        const prev = index > 0 ? items[index - 1] : null
        if (!prev) return classifyDayDelta(null)
        const days = Math.max(1, daysBetween(prev.date, item.date))
        const delta = Math.round(((item.weight - prev.weight) / days) * 10) / 10
        return classifyDayDelta(delta)
      })
    },

    /** Текущий ПП-стрик: подряд идущие записи без «чёрной» зоны, считая с конца. */
    currentStreak(): number {
      const classes = this.dailyDeltaClasses
      let streak = 0
      for (let i = classes.length - 1; i >= 0; i--) {
        if (classes[i] === 'strong') break
        streak++
      }
      return streak
    },

    /** Лучший ПП-стрик за всю историю. */
    bestStreak(): number {
      const classes = this.dailyDeltaClasses
      let best = 0
      let current = 0
      for (const cls of classes) {
        if (cls === 'strong') {
          current = 0
        } else {
          current++
          best = Math.max(best, current)
        }
      }
      return best
    },
  },

  actions: {
    async load() {
      this.loading = true
      this.error = null
      const { data, error } = await fetchAllPages((from, to) =>
        supabase
          .from('weight_logs')
          .select('*')
          .order('date', { ascending: true })
          .order('id')
          .range(from, to),
      )
      if (error) this.error = error.message
      else {
        this.items = (data as WeightLogRow[]).map(mapWeightLog)
        // Неотправленное поверх серверного — иначе после загрузки пропало бы из истории.
        for (const input of this.queue) this.applyLocally(input)
      }
      this.loading = false
    },

    applyLocally(input: WeightLogInput) {
      const local: WeightLog = { id: `${LOCAL_ID_PREFIX}${input.date}`, ...input }
      const index = this.items.findIndex((item) => item.date === input.date)
      if (index >= 0) this.items[index] = local
      else this.items.push(local)
    },

    replaceWithSaved(saved: WeightLog) {
      const index = this.items.findIndex((item) => item.date === saved.date)
      if (index >= 0) this.items[index] = saved
      else this.items.push(saved)
    },

    persistQueue() {
      writeCache(QUEUE_KEY, this.queue)
    },

    /** Отправить взвешивания, сохранённые без сети. На сетевой ошибке останавливается. */
    async flushQueue(): Promise<void> {
      while (this.queue.length) {
        const input = this.queue[0]
        const { data, error } = await supabase
          .from('weight_logs')
          .upsert(toRow(input), { onConflict: 'user_id,date' })
          .select()
          .single()
        if (error) {
          if (!isOfflineError(error.message)) this.error = error.message
          return
        }
        this.queue.shift()
        this.persistQueue()
        this.replaceWithSaved(mapWeightLog(data as WeightLogRow))
      }
    },

    /** Сохранить взвешивание; без сети — в очередь на телефоне (уйдёт при появлении интернета). */
    async upsert(input: WeightLogInput): Promise<boolean> {
      this.error = null

      const queueLocally = () => {
        this.queue = [...this.queue.filter((item) => item.date !== input.date), input]
        this.persistQueue()
        this.applyLocally(input)
        return true
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return queueLocally()

      const { data, error } = await supabase
        .from('weight_logs')
        .upsert(toRow(input), { onConflict: 'user_id,date' })
        .select()
        .single()

      if (error) {
        if (isOfflineError(error.message)) return queueLocally()
        this.error = error.message
        return false
      }

      this.replaceWithSaved(mapWeightLog(data as WeightLogRow))
      return true
    },

    /** Удалить с возможностью отмены: сразу пропадает, на сервере удаляется через 5 с. */
    remove(id: string) {
      const item = this.items.find((entry) => entry.id === id)
      if (!item) return
      const queued = this.queue.find((entry) => entry.date === item.date)
      deleteWithUndo({
        text: 'Запись веса удалена',
        apply: () => {
          this.items = this.items.filter((entry) => entry.id !== id)
          this.queue = this.queue.filter((entry) => entry.date !== item.date)
          this.persistQueue()
        },
        revert: () => {
          if (!this.items.some((entry) => entry.id === id)) this.items.push(item)
          if (queued && !this.queue.some((entry) => entry.date === queued.date)) this.queue.push(queued)
          this.persistQueue()
        },
        commit: async () => {
          if (id.startsWith(LOCAL_ID_PREFIX)) return true
          const { error } = await supabase.from('weight_logs').delete().eq('id', id)
          if (error) this.error = error.message
          return !error
        },
      })
    },
  },
})
