import { defineStore } from 'pinia'
import { useWorkEntryStore } from '@/entities/WorkEntry'
import {
  goalProgress,
  stageProgress,
  useWorkProjectStore,
  type WorkGoalProgress,
  type WorkStageProgress,
} from '@/entities/WorkProject'
import { useWorkSettingsStore } from '@/entities/WorkSettings'
import { todayISO } from '@/shared/lib/date'
import { formatHours, parseDuration, splitDuration } from '@/shared/lib/duration'
import { showSaveError, showToast } from '@/shared/lib/toast'
import { MAX_DAY_MINUTES, WORK_DURATION_PRESETS } from '@/shared/config/work'
import type { WorkLevel } from '@/shared/types/work'

/** Значение чипа «без проекта» (у BaseChips значения — строки). */
export const NO_PROJECT = ''

interface Form {
  date: string
  projectId: string
  hours: string
  minutes: string
  note: string
}

interface State {
  form: Form
  /** true, как только пользователь сам тронул дату — тогда автообновление на сегодня отключается. */
  dateTouched: boolean
  /** Проект выбран руками — не подменяем его «проектом прошлой записи». */
  projectTouched: boolean
  submitting: boolean
}

function initialForm(): Form {
  return { date: todayISO(), projectId: NO_PROJECT, hours: '', minutes: '', note: '' }
}

export const useLogWorkTimeStore = defineStore('logWorkTime', {
  state: (): State => ({ form: initialForm(), dateTouched: false, projectTouched: false, submitting: false }),

  getters: {
    /** В форме есть несохранённый ввод — нельзя перезагружать страницу ради обновления. */
    isDirty: (state): boolean =>
      state.form.hours.trim() !== '' || state.form.minutes.trim() !== '' || state.form.note.trim() !== '',

    totalMinutes: (state): number | null => parseDuration(state.form.hours, state.form.minutes),

    /** Сколько уже записано за выбранный день. */
    dayMinutes: (state): number => useWorkEntryStore().minutesOn(state.form.date),

    /** Каким станет день после сохранения. */
    dayLevelAfter(): WorkLevel {
      return useWorkSettingsStore().levelFor(this.dayMinutes + (this.totalMinutes ?? 0))
    },

    durationError(): string | null {
      const total = this.totalMinutes
      if (total == null) return null
      if (total <= 0) return 'Укажи больше нуля'
      if (this.dayMinutes + total > MAX_DAY_MINUTES) return 'В сутках только 24 часа'
      return null
    },

    /** Цель выбранного проекта с учётом введённого — «станет 31,5 из 40 ч». Без цели — null. */
    projectGoal(state): WorkGoalProgress | null {
      if (state.form.projectId === NO_PROJECT) return null
      const project = useWorkProjectStore().byId(state.form.projectId)
      if (!project?.goalMinutes) return null
      const added = this.durationError ? 0 : (this.totalMinutes ?? 0)
      return goalProgress(useWorkEntryStore().totalForProject(project.id) + added, project.goalMinutes)
    },

    /** Уровень, на котором проект сейчас, с учётом введённого. Уровней нет или все пройдены — null. */
    projectStage(state): WorkStageProgress | null {
      const project = useWorkProjectStore().byId(state.form.projectId)
      if (!project?.stages.length) return null
      const done = useWorkEntryStore().totalForProject(project.id)
      const index = stageProgress(done, project.stages).findIndex((stage) => stage.current)
      if (index < 0) return null
      const added = this.durationError ? 0 : (this.totalMinutes ?? 0)
      return stageProgress(done + added, project.stages)[index]
    },

    /** Чипы проектов: активные по алфавиту и «Без проекта» в конце. Проектов нет — пусто. */
    projectOptions(): { value: string; label: string }[] {
      const active = useWorkProjectStore().active
      if (!active.length) return []
      return [...active.map((project) => ({ value: project.id, label: project.name })), { value: NO_PROJECT, label: 'Без проекта' }]
    },

    /** Чипы быстрой длительности: «30 мин», «1 ч», «1,5 ч»… */
    presetOptions: (): { value: string; label: string }[] =>
      WORK_DURATION_PRESETS.map((minutes) => ({
        value: String(minutes),
        label: minutes < 60 ? `${minutes} мин` : `${formatHours(minutes)} ч`,
      })),

    /** Какой быстрый чип подсветить: введённое совпадает с ним. */
    activePreset(): string {
      const total = this.totalMinutes
      return total != null && WORK_DURATION_PRESETS.includes(total) ? String(total) : ''
    },

    canSubmit(state): boolean {
      return state.form.date !== '' && this.totalMinutes != null && this.durationError == null
    },
  },

  actions: {
    /** Перед открытием шторки: сегодняшняя дата и проект прошлой записи, если пользователь их не трогал. */
    prepare() {
      this.refreshDateIfUntouched()
      if (this.projectTouched) return
      const projects = useWorkProjectStore()
      const last = useWorkEntryStore().lastProjectId
      const lastActive = last && projects.active.some((project) => project.id === last) ? last : null
      this.form.projectId = lastActive ?? projects.active[0]?.id ?? NO_PROJECT
    },

    setDate(date: string) {
      this.form.date = date
      this.dateTouched = true
    },

    refreshDateIfUntouched() {
      if (!this.dateTouched) this.form.date = todayISO()
    },

    setProject(projectId: string) {
      this.form.projectId = projectId
      this.projectTouched = true
    },

    /** Быстрая длительность: раскладывает минуты по полям «часы» и «минуты». */
    applyPreset(minutes: number) {
      const { hours, minutes: rest } = splitDuration(minutes)
      this.form.hours = hours
      this.form.minutes = rest
    },

    async submit(): Promise<boolean> {
      const minutes = this.totalMinutes
      if (!this.canSubmit || minutes == null) return false

      this.submitting = true
      const entries = useWorkEntryStore()
      const queuedBefore = entries.queue.length
      // Эта запись закрывает цель проекта — скажем об этом вместо обычного «Часы записаны».
      const goal = this.projectGoal
      const closesGoal = goal != null && goal.reached && goal.doneMinutes - minutes < goal.goalMinutes
      const closedStage = this.projectStage?.progress.reached ? this.projectStage.name : null
      const projectName = useWorkProjectStore().nameOf(this.form.projectId)
      const ok = await entries.add({
        date: this.form.date,
        projectId: this.form.projectId === NO_PROJECT ? null : this.form.projectId,
        minutes,
        note: this.form.note.trim() || null,
      })
      this.submitting = false

      if (!ok) showSaveError(entries.error)
      else if (entries.queue.length > queuedBefore) {
        showToast('Нет сети — часы сохранены на телефоне, отправятся позже', { tone: 'info', durationMs: 5000 })
      } else if (closesGoal) showToast(`Цель «${projectName}» выполнена!`)
      else showToast(closedStage ? `Уровень «${closedStage}» пройден!` : 'Часы записаны')
      if (ok) this.reset()
      return ok
    },

    /** После сохранения проект остаётся выбранным — следующая запись чаще всего по нему же. */
    reset() {
      const projectId = this.form.projectId
      this.form = { ...initialForm(), projectId }
      this.dateTouched = false
    },
  },
})
