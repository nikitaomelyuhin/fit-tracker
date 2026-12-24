import { defineStore } from 'pinia'
import { supabase } from '@/shared/supabase'
import { fetchAllPages } from '@/shared/lib/fetchAllPages'
import { todayISO } from '@/shared/lib/date'
import type { LifeAutoSource } from '@/shared/types/life'
import { currentBodyFatPct, useWeightLogStore } from '@/entities/WeightLog'
import { useWorkoutStore } from '@/entities/Workout'
import { mapLifeValue } from '../helpers/mapLifeValue'
import { stageValueKey } from '../helpers/progress'
import { benchOneRepMax, gymWeeksShare } from '../helpers/autoValues'
import { mapLifeValueHistory } from '../helpers/mapLifeValueHistory'
import type {
  LifeAutoValues,
  LifeValue,
  LifeValueChange,
  LifeValueHistoryItem,
  LifeValueHistoryRow,
  LifeValueReader,
  LifeValueRow,
} from './types'

interface State {
  items: LifeValue[]
  /** Прошлые изменения по возрастанию времени; пусто, пока не выполнен supabase/life_history.sql. */
  history: LifeValueHistoryItem[]
  loading: boolean
  error: string | null
  /** Таблицы life_values ещё нет — не выполнен supabase/life.sql. Остальное приложение при этом работает. */
  tableMissing: boolean
}

/** Коды PostgREST/Postgres «такой таблицы нет». */
const MISSING_TABLE_CODES = new Set(['PGRST205', '42P01'])

/** Читатель значений поверх словаря «ключ → число» и значений из приложения. */
export function makeLifeReader(values: Map<string, number>, auto: LifeAutoValues): LifeValueReader {
  return {
    number: (key) => values.get(key) ?? null,
    stageDone: (itemKey, stageKey, initiallyDone) => {
      const stored = values.get(stageValueKey(itemKey, stageKey))
      return stored == null ? Boolean(initiallyDone) : stored > 0
    },
    auto: (source: LifeAutoSource) => auto[source],
  }
}

/**
 * Раздел «Жизнь»: введённые значения пунктов (шкалы, субъективные проценты,
 * отметки этапов). Структура аспектов и расчёт процентов — в shared/config/life и
 * helpers/progress: конфиг грузится только вместе с разделом, не в стартовом бандле.
 */
export const useLifeValueStore = defineStore('lifeValue', {
  state: (): State => ({ items: [], history: [], loading: false, error: null, tableMissing: false }),

  getters: {
    valueMap: (state): Map<string, number> => new Map(state.items.map((item) => [item.key, item.value])),

    /** Вес, % жира, жим и режим зала — из «Фитнеса», руками не вводятся. */
    autoValues: (): LifeAutoValues => {
      const weightLog = useWeightLogStore()
      const workouts = useWorkoutStore()
      const today = todayISO()
      const hasWorkouts = workouts.items.length > 0
      return {
        weight: weightLog.smoothedWeight ?? weightLog.byDateDesc[0]?.weight ?? null,
        bodyFat: currentBodyFatPct(),
        benchE1rm: benchOneRepMax(workouts.items, today),
        gymWeeksShare: hasWorkouts ? gymWeeksShare(workouts.items.map((item) => item.date), today) : null,
      }
    },

    reader(): LifeValueReader {
      return makeLifeReader(this.valueMap, this.autoValues)
    },
  },

  actions: {
    async load() {
      this.loading = true
      this.error = null
      const { data, error } = await supabase.from('life_values').select('key, value')
      this.tableMissing = Boolean(error && MISSING_TABLE_CODES.has(error.code))
      if (this.tableMissing) this.items = []
      else if (error) this.error = error.message
      else this.items = (data as LifeValueRow[]).map(mapLifeValue)
      if (!this.tableMissing) await this.loadHistory()
      this.loading = false
    },

    /** История нужна только Герою: нет таблицы или сети — раздел работает на текущих значениях. */
    async loadHistory() {
      const { data, error } = await fetchAllPages((from, to) =>
        supabase
          .from('life_value_history')
          .select('key, value, changed_at')
          .order('changed_at', { ascending: true })
          .order('id')
          .range(from, to),
      )
      if (!error) this.history = (data as LifeValueHistoryRow[]).map(mapLifeValueHistory)
    },

    /** Сохранить пачку изменений: числа — upsert по ключу, null — удалить значение. */
    async saveMany(changes: LifeValueChange[]): Promise<boolean> {
      this.error = null
      const upserts = changes.filter((change): change is LifeValue => change.value != null)
      const removals = changes.filter((change) => change.value == null).map((change) => change.key)
      const updatedAt = new Date().toISOString()

      if (upserts.length) {
        const { error } = await supabase
          .from('life_values')
          .upsert(
            upserts.map((change) => ({ key: change.key, value: change.value, updated_at: updatedAt })),
            { onConflict: 'user_id,key' },
          )
        if (error) {
          this.error = error.message
          return false
        }
      }
      if (removals.length) {
        const { error } = await supabase.from('life_values').delete().in('key', removals)
        if (error) {
          this.error = error.message
          return false
        }
      }

      const map = new Map(this.valueMap)
      for (const change of upserts) map.set(change.key, change.value)
      for (const key of removals) map.delete(key)
      this.items = [...map].map(([key, value]) => ({ key, value }))
      // В базе изменение записал триггер; здесь — то же самое, чтобы не перезагружать.
      if (this.history.length) {
        const date = todayISO()
        this.history.push(...changes.map(({ key, value }) => ({ key, value, date })))
      }
      return true
    },
  },
})
