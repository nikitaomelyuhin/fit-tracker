import { defineStore } from 'pinia'
import {
  aspectPercent,
  formatLifeNumber,
  isComputedScale,
  itemPercent,
  scalePercent,
  scaleValue,
  makeLifeReader,
  stageValueKey,
  useLifeValueStore,
  type LifeValueChange,
  type LifeValueReader,
} from '@/entities/LifeValue'
import { LIFE_ASPECTS } from '@/shared/config/life'
import { toNumber } from '@/shared/lib/number'
import { showSaveError, showToast } from '@/shared/lib/toast'
import { registerUnsavedInputCheck } from '@/shared/lib/unsavedInput'
import type {
  LifeAspect,
  LifeAspectKey,
  LifeCheckpoint,
  LifeItem,
  LifeScaleItem,
  LifeWeightedItem,
} from '@/shared/types/life'
import type { EditLifeAspectForm } from './types'

interface State {
  aspectKey: LifeAspectKey | null
  form: EditLifeAspectForm
  touched: boolean
  submitting: boolean
}

/** Пункт вводится числом руками (шкала без автоисточника, субъективный %, справочная цифра). */
function hasNumberField(item: LifeItem): boolean {
  return item.kind === 'subjective' || item.kind === 'info' || (item.kind === 'scale' && !isComputedScale(item))
}

/** Значение поля: число, null — пусто, NaN — введено не число. */
function parseField(raw: string | undefined): number | null {
  if (raw == null || raw.trim() === '') return null
  return toNumber(raw.replace(/\s/g, '')) ?? Number.NaN
}

/** Пустая форма до открытия аспекта. */
function emptyForm(): EditLifeAspectForm {
  return { numbers: {}, stages: {} }
}

/**
 * Правка одного аспекта «Жизни» в шторке: поля шкал и процентов, отметки этапов.
 * Сохраняется кнопкой одной пачкой; пока не сохранено, процент аспекта сверху
 * считается по черновику.
 */
export const useEditLifeAspectStore = defineStore('editLifeAspect', {
  state: (): State => ({ aspectKey: null, form: emptyForm(), touched: false, submitting: false }),

  getters: {
    aspect: (state): LifeAspect | null => LIFE_ASPECTS.find((item) => item.key === state.aspectKey) ?? null,

    /** Ошибки полей по ключу пункта. */
    errors(): Record<string, string> {
      const errors: Record<string, string> = {}
      for (const item of this.aspect?.items ?? []) {
        if (!hasNumberField(item)) continue
        const value = parseField(this.form.numbers[item.key])
        if (value == null) continue
        if (Number.isNaN(value)) errors[item.key] = 'Введи число'
        else if (value < 0) errors[item.key] = 'Не меньше нуля'
        else if (item.kind === 'subjective' && value > 100) errors[item.key] = 'От 0 до 100'
      }
      return errors
    },

    /** Что поменялось относительно сохранённого. */
    changes(): LifeValueChange[] {
      const saved = useLifeValueStore()
      const changes: LifeValueChange[] = []
      for (const item of this.aspect?.items ?? []) {
        if (hasNumberField(item)) {
          const value = parseField(this.form.numbers[item.key])
          if (value != null && Number.isNaN(value)) continue
          if (value !== (saved.valueMap.get(item.key) ?? null)) changes.push({ key: item.key, value })
        }
        if (item.kind === 'checklist' || item.kind === 'ladder') {
          for (const stage of item.stages) {
            const key = stageValueKey(item.key, stage.key)
            const done = this.form.stages[key] ?? false
            if (done !== saved.reader.stageDone(item.key, stage.key, stage.initiallyDone)) {
              changes.push({ key, value: done ? 1 : 0 })
            }
          }
        }
      }
      return changes
    },

    isDirty(): boolean {
      return this.touched && this.changes.length > 0
    },

    canSubmit(): boolean {
      return this.isDirty && !Object.keys(this.errors).length && !this.submitting
    },

    /** Читатель значений с учётом черновика — для процента до сохранения. */
    draftReader(): LifeValueReader {
      const saved = useLifeValueStore()
      const values = new Map(saved.valueMap)
      for (const change of this.changes) {
        if (change.value == null) values.delete(change.key)
        else values.set(change.key, change.value)
      }
      return makeLifeReader(values, saved.autoValues)
    },

    draftPercent(): number {
      return this.aspect ? aspectPercent(this.aspect, this.draftReader) : 0
    },

    /** Процент пункта 0–100 по черновику. */
    itemPercentOf(): (item: LifeWeightedItem) => number {
      return (item) => itemPercent(item, this.draftReader)
    },

    /** Значение шкалы по черновику (у автоисточника — из приложения). */
    scaleValueOf(): (item: LifeScaleItem) => number | null {
      return (item) => scaleValue(item, this.draftReader)
    },

    /** Контрольная точка уже пройдена. */
    checkpointReached(): (item: LifeScaleItem, point: LifeCheckpoint) => boolean {
      return (item, point) => {
        const value = this.scaleValueOf(item)
        return value != null && point.percent > 0 && scalePercent(value, item.checkpoints) >= point.percent
      }
    },
  },

  actions: {
    /** Открыть аспект: поля заполняются сохранёнными значениями. */
    open(key: LifeAspectKey) {
      this.aspectKey = key
      this.touched = false
      this.fillFromSaved()
    },

    fillFromSaved() {
      const saved = useLifeValueStore()
      const form = emptyForm()
      for (const item of this.aspect?.items ?? []) {
        if (hasNumberField(item)) {
          const value = saved.valueMap.get(item.key)
          form.numbers[item.key] = value == null ? '' : formatLifeNumber(value).replace(/\s/g, '')
        }
        if (item.kind === 'checklist' || item.kind === 'ladder') {
          for (const stage of item.stages) {
            form.stages[stageValueKey(item.key, stage.key)] = saved.reader.stageDone(
              item.key,
              stage.key,
              stage.initiallyDone,
            )
          }
        }
      }
      this.form = form
    },

    setNumber(key: string, value: string) {
      this.form.numbers[key] = value
      this.touched = true
    },

    toggleStage(itemKey: string, stageKey: string) {
      const key = stageValueKey(itemKey, stageKey)
      this.form.stages[key] = !this.form.stages[key]
      this.touched = true
    },

    async submit(): Promise<boolean> {
      if (!this.canSubmit) return false
      this.submitting = true
      const saved = useLifeValueStore()
      const ok = await saved.saveMany(this.changes)
      this.submitting = false
      if (!ok) {
        showSaveError(saved.error)
        return false
      }
      this.touched = false
      this.fillFromSaved()
      showToast(`«${this.aspect?.title}» сохранено`)
      return true
    },
  },
})

// Модуль грузится лениво — обновление PWA узнаёт о черновике через реестр.
registerUnsavedInputCheck(() => useEditLifeAspectStore().isDirty)
