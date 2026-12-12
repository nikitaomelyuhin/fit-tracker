import { defineStore } from 'pinia'
import { supabase } from '@/shared/supabase'
import { DEFAULT_WORK_THRESHOLDS } from '@/shared/config/work'
import type { WorkLevel, WorkThresholds } from '@/shared/types/work'
import { nextWorkLevel, workLevel } from '../helpers/workLevel'
import type { NextWorkLevel, WorkSettingsRow } from './types'

interface State {
  thresholds: WorkThresholds
  loading: boolean
  error: string | null
}

function fromRow(row: WorkSettingsRow): WorkThresholds {
  return { min: row.min_minutes, good: row.good_minutes, great: row.great_minutes, top: row.top_minutes }
}

/** Шкала рабочего дня: пороги «минимум / хорошо / отлично / топ». Одна строка на пользователя. */
export const useWorkSettingsStore = defineStore('workSettings', {
  state: (): State => ({
    thresholds: { ...DEFAULT_WORK_THRESHOLDS },
    loading: false,
    error: null,
  }),

  getters: {
    levelFor(): (minutes: number) => WorkLevel {
      return (minutes) => workLevel(minutes, this.thresholds)
    },

    nextLevelFor(): (minutes: number) => NextWorkLevel | null {
      return (minutes) => nextWorkLevel(minutes, this.thresholds)
    },
  },

  actions: {
    async load() {
      this.loading = true
      this.error = null
      const { data, error } = await supabase
        .from('work_settings')
        .select('min_minutes, good_minutes, great_minutes, top_minutes')
        .maybeSingle()
      if (error) this.error = error.message
      // Строки ещё нет (шкалу не меняли) — действует шкала по умолчанию.
      else this.thresholds = data ? fromRow(data as WorkSettingsRow) : { ...DEFAULT_WORK_THRESHOLDS }
      this.loading = false
    },

    async save(thresholds: WorkThresholds): Promise<boolean> {
      this.error = null
      const { data, error } = await supabase
        .from('work_settings')
        .upsert(
          {
            min_minutes: thresholds.min,
            good_minutes: thresholds.good,
            great_minutes: thresholds.great,
            top_minutes: thresholds.top,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' },
        )
        .select('min_minutes, good_minutes, great_minutes, top_minutes')
        .single()
      if (error) {
        this.error = error.message
        return false
      }
      this.thresholds = fromRow(data as WorkSettingsRow)
      return true
    },
  },
})
