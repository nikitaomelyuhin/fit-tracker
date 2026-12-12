import { defineStore } from 'pinia'
import { useWorkSettingsStore, validateThresholds } from '@/entities/WorkSettings'
import { DEFAULT_WORK_THRESHOLDS } from '@/shared/config/work'
import { formatHours } from '@/shared/lib/duration'
import { toNumber } from '@/shared/lib/number'
import { showSaveError, showToast } from '@/shared/lib/toast'
import type { WorkThresholds } from '@/shared/types/work'
import type { WorkScaleField, WorkScaleForm } from './types'

export const WORK_SCALE_FIELDS: WorkScaleField[] = [
  { key: 'min', level: 'min' },
  { key: 'good', level: 'good' },
  { key: 'great', level: 'great' },
  { key: 'top', level: 'top' },
]

interface State {
  form: WorkScaleForm
  /** Пользователь правил поля — тогда свежие данные с сервера форму не перетирают. */
  touched: boolean
  submitting: boolean
}

function toForm(thresholds: WorkThresholds): WorkScaleForm {
  return {
    min: formatHours(thresholds.min),
    good: formatHours(thresholds.good),
    great: formatHours(thresholds.great),
    top: formatHours(thresholds.top),
  }
}

function hoursToMinutes(value: string): number {
  const hours = toNumber(value)
  return hours == null ? Number.NaN : Math.round(hours * 60)
}

export const useEditWorkScaleStore = defineStore('editWorkScale', {
  state: (): State => ({ form: toForm(DEFAULT_WORK_THRESHOLDS), touched: false, submitting: false }),

  getters: {
    /** Пороги из формы в минутах (NaN, где введено не число — его поймает проверка). */
    thresholds: (state): WorkThresholds => ({
      min: hoursToMinutes(state.form.min),
      good: hoursToMinutes(state.form.good),
      great: hoursToMinutes(state.form.great),
      top: hoursToMinutes(state.form.top),
    }),

    error(): string | null {
      return validateThresholds(this.thresholds)
    },

    /** Форма отличается от сохранённой шкалы. */
    isDirty(): boolean {
      const saved = useWorkSettingsStore().thresholds
      const current = this.thresholds
      return (Object.keys(saved) as (keyof WorkThresholds)[]).some((key) => saved[key] !== current[key])
    },

    /** Есть правки, которые ещё не сохранены (для отложенного обновления PWA). */
    hasUnsavedInput(state): boolean {
      return state.touched && this.isDirty
    },

    canSubmit(): boolean {
      return this.isDirty && this.error == null && !this.submitting
    },

    isDefault(): boolean {
      const current = this.thresholds
      return (Object.keys(DEFAULT_WORK_THRESHOLDS) as (keyof WorkThresholds)[]).every(
        (key) => DEFAULT_WORK_THRESHOLDS[key] === current[key],
      )
    },
  },

  actions: {
    setField(key: keyof WorkThresholds, value: string) {
      this.form[key] = value
      this.touched = true
    },

    /** Подтянуть сохранённую шкалу в форму, если пользователь ничего не правил. */
    syncFromSettings() {
      if (!this.touched) this.form = toForm(useWorkSettingsStore().thresholds)
    },

    resetToDefaults() {
      this.form = toForm(DEFAULT_WORK_THRESHOLDS)
      this.touched = true
    },

    async submit() {
      if (!this.canSubmit) return
      this.submitting = true
      const settings = useWorkSettingsStore()
      const ok = await settings.save(this.thresholds)
      this.submitting = false
      if (!ok) {
        showSaveError(settings.error)
        return
      }
      this.touched = false
      this.syncFromSettings()
      showToast('Шкала дня сохранена')
    },
  },
})
