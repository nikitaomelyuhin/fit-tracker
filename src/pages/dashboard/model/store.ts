import { watch } from 'vue'
import { defineStore } from 'pinia'
import { useWeightLogStore, type WeightLog } from '@/entities/WeightLog'
import { useWorkoutStore, type Workout } from '@/entities/Workout'
import { useExerciseStore, type Exercise } from '@/entities/Exercise'
import { useProductStore, type Product } from '@/entities/Product'
import { useDiaryEntryStore, type DiaryEntry } from '@/entities/DiaryEntry'
import { useProgressPhotoStore } from '@/entities/ProgressPhoto'
import { useCheatDayStore, type CheatDay } from '@/entities/CheatDay'
import { useWorkEntryStore, type WorkEntry } from '@/entities/WorkEntry'
import { useWorkProjectStore, type WorkProject } from '@/entities/WorkProject'
import { useWorkSettingsStore } from '@/entities/WorkSettings'
import type { LifeValue } from '@/entities/LifeValue'
import type { WorkThresholds } from '@/shared/types/work'
import { readCache, writeCache } from '@/shared/lib/offlineCache'
import { isOfflineError } from '@/shared/lib/network'

/** Через сколько после последней удачной загрузки данные считаются устаревшими при возврате во вкладку. */
const STALE_AFTER_MS = 30_000

interface State {
  loading: boolean
  /** Есть что показать (загрузилось с сервера или из локальной копии) — до этого полноэкранный лоадер. */
  loadedOnce: boolean
  lastSuccessAt: number
  error: string | null
}

let inFlight: Promise<void> | null = null
let cacheBound = false
let lifeCacheBound = false

/**
 * Локальная копия данных: при старте сразу показываем последнее сохранённое (в т.ч.
 * без интернета), а любые изменения в сторах тут же пишем обратно. Фото не кэшируем —
 * у них временные ссылки, без сети картинки всё равно не загрузятся.
 */
function bindLocalCache(): boolean {
  const weightLog = useWeightLogStore()
  const workouts = useWorkoutStore()
  const exercises = useExerciseStore()
  const products = useProductStore()
  const diary = useDiaryEntryStore()
  const cheatDays = useCheatDayStore()
  const workEntries = useWorkEntryStore()
  const workProjects = useWorkProjectStore()
  const workSettings = useWorkSettingsStore()

  const cachedWeight = readCache<WeightLog[]>('weight')
  const cachedWorkouts = readCache<Workout[]>('workouts')
  const cachedExercises = readCache<Exercise[]>('exercises')
  const cachedProducts = readCache<Product[]>('products')
  const cachedDiary = readCache<DiaryEntry[]>('diary')
  const cachedCheatDays = readCache<CheatDay[]>('cheat-days')
  const cachedWorkEntries = readCache<WorkEntry[]>('work-entries')
  const cachedWorkProjects = readCache<WorkProject[]>('work-projects')
  const cachedWorkScale = readCache<WorkThresholds>('work-scale')

  if (cachedWeight && !weightLog.items.length) weightLog.items = cachedWeight
  if (cachedWorkouts && !workouts.items.length) workouts.items = cachedWorkouts
  if (cachedExercises && !exercises.items.length) exercises.items = cachedExercises
  if (cachedProducts && !products.items.length) products.items = cachedProducts
  if (cachedDiary && !diary.items.length) diary.items = cachedDiary
  if (cachedCheatDays && !cheatDays.items.length) cheatDays.items = cachedCheatDays
  if (cachedWorkEntries && !workEntries.items.length) workEntries.items = cachedWorkEntries
  if (cachedWorkProjects && !workProjects.items.length) workProjects.items = cachedWorkProjects
  if (cachedWorkScale) workSettings.thresholds = cachedWorkScale

  watch(() => weightLog.items, (items) => writeCache('weight', items), { deep: true })
  watch(() => workouts.items, (items) => writeCache('workouts', items), { deep: true })
  watch(() => exercises.items, (items) => writeCache('exercises', items), { deep: true })
  watch(() => products.items, (items) => writeCache('products', items), { deep: true })
  watch(() => diary.items, (items) => writeCache('diary', items), { deep: true })
  watch(() => cheatDays.items, (items) => writeCache('cheat-days', items), { deep: true })
  watch(() => workEntries.items, (items) => writeCache('work-entries', items), { deep: true })
  watch(() => workProjects.items, (items) => writeCache('work-projects', items), { deep: true })
  watch(() => workSettings.thresholds, (thresholds) => writeCache('work-scale', thresholds), { deep: true })

  return Boolean(cachedWeight || cachedWorkouts || cachedDiary || cachedWorkEntries)
}

/**
 * Раздел «Жизнь» грузится отдельным куском — его стор и конфиг аспектов не входят
 * в стартовый бандл. Локальная копия — как у остальных. Возвращает ошибку загрузки.
 */
async function loadLifeValues(): Promise<string | null> {
  const { useLifeValueStore } = await import('@/entities/LifeValue')
  const lifeValues = useLifeValueStore()
  if (!lifeCacheBound) {
    lifeCacheBound = true
    const cached = readCache<LifeValue[]>('life-values')
    if (cached && !lifeValues.items.length) lifeValues.items = cached
    watch(() => lifeValues.items, (items) => writeCache('life-values', items), { deep: true })
  }
  await lifeValues.load()
  return lifeValues.error
}

export const useDashboardSyncStore = defineStore('dashboardSync', {
  state: (): State => ({ loading: false, loadedOnce: false, lastSuccessAt: 0, error: null }),

  actions: {
    /**
     * Отправляет накопленное офлайн (вес, тренировки, упражнения, еда, рабочие часы) и грузит
     * все данные всех приложений — переключение между фитнесом, работой и жизнью мгновенное.
     * Параллельные вызовы склеиваются в один запрос.
     */
    loadAll(): Promise<void> {
      if (inFlight) return inFlight

      if (!cacheBound) {
        cacheBound = true
        if (bindLocalCache()) this.loadedOnce = true
      }

      const weightLog = useWeightLogStore()
      const workouts = useWorkoutStore()
      const exercises = useExerciseStore()
      const diary = useDiaryEntryStore()
      const workEntries = useWorkEntryStore()
      const stores = [
        weightLog,
        workouts,
        exercises,
        useProductStore(),
        diary,
        useProgressPhotoStore(),
        useCheatDayStore(),
        workEntries,
        useWorkProjectStore(),
        useWorkSettingsStore(),
      ]

      this.loading = true
      // Сначала отправляем сохранённое без сети, потом грузим — чтобы загрузка уже включала его.
      inFlight = Promise.all([
        weightLog.flushQueue(),
        workouts.flushQueue(),
        exercises.flushQueue(),
        diary.flushQueue(),
        workEntries.flushQueue(),
      ])
        .then(() => Promise.all([loadLifeValues(), ...stores.map((store) => store.load())]))
        .then(([lifeError]) => {
          const errors = [lifeError, ...stores.map((store) => store.error)].filter((error): error is string =>
            Boolean(error),
          )
          if (!errors.length) {
            this.error = null
            this.lastSuccessAt = Date.now()
          } else if (errors.every((error) => isOfflineError(error))) {
            this.error = 'Нет интернета — показаны последние сохранённые данные.'
          } else {
            this.error = 'Не удалось загрузить данные — проблема с сетью или сервером.'
          }
        })
        .finally(() => {
          this.loading = false
          this.loadedOnce = true
          inFlight = null
        })
      return inFlight
    },

    /** Перезагрузить, если данные старше STALE_AFTER_MS (или прошлая загрузка упала). */
    refreshIfStale(): Promise<void> | undefined {
      if (this.error || Date.now() - this.lastSuccessAt > STALE_AFTER_MS) return this.loadAll()
    },
  },
})
