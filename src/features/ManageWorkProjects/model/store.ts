import { defineStore } from 'pinia'
import {
  goalProgress,
  parseProjectGoal,
  stageProgress,
  stagesTotal,
  useWorkProjectStore,
  type WorkProject,
  type WorkStage,
} from '@/entities/WorkProject'
import { useWorkEntryStore } from '@/entities/WorkEntry'
import { MAX_PROJECT_GOAL_HOURS, projectColorToken } from '@/shared/config/work'
import { formatHours } from '@/shared/lib/duration'
import { showSaveError, showToast } from '@/shared/lib/toast'
import type { WorkProjectRowView, WorkStageDraft } from './types'

interface State {
  /** Новый проект: название и цель в часах (пусто — без цели). */
  form: { name: string; goal: string }
  /** Проект, который сейчас правят, и черновики имени и цели. */
  editingId: string | null
  editName: string
  editGoal: string
  /** Уровни в правке; пусто — у проекта одна общая цель. */
  editStages: WorkStageDraft[]
  submitting: boolean
}

function toRowView(project: WorkProject): WorkProjectRowView {
  const totalMinutes = useWorkEntryStore().totalForProject(project.id)
  return {
    project,
    colorToken: projectColorToken(project.color),
    totalMinutes,
    goal: goalProgress(totalMinutes, project.goalMinutes),
    stages: stageProgress(totalMinutes, project.stages),
  }
}

/** Цель для поля ввода: 2400 → «40», 750 → «12,5»; без цели — пусто. */
function goalToInput(goalMinutes: number | null): string {
  return goalMinutes ? formatHours(goalMinutes) : ''
}

let nextDraftKey = 0

function stageDraft(name = '', hours = ''): WorkStageDraft {
  return { key: nextDraftKey++, name, hours }
}

function isEmptyDraft(draft: WorkStageDraft): boolean {
  return draft.name.trim() === '' && draft.hours.trim() === ''
}

function sameStages(a: WorkStage[], b: WorkStage[]): boolean {
  return a.length === b.length && a.every((stage, i) => stage.name === b[i].name && stage.minutes === b[i].minutes)
}

export const useManageWorkProjectsStore = defineStore('manageWorkProjects', {
  state: (): State => ({
    form: { name: '', goal: '' },
    editingId: null,
    editName: '',
    editGoal: '',
    editStages: [],
    submitting: false,
  }),

  getters: {
    isDirty: (state): boolean =>
      state.form.name.trim() !== '' || state.form.goal.trim() !== '' || state.editingId !== null,
    formGoalError: (state): string | null => parseProjectGoal(state.form.goal).error,

    /** Заполненные уровни из правки; совсем пустые строки не считаются. */
    parsedStages: (state): WorkStage[] =>
      state.editStages
        .filter((draft) => !isEmptyDraft(draft))
        .map((draft) => ({ name: draft.name.trim(), minutes: parseProjectGoal(draft.hours).goalMinutes ?? 0 })),

    editGoalError(state): string | null {
      if (!state.editingId) return null
      if (!state.editStages.length) return parseProjectGoal(state.editGoal).error
      for (const draft of state.editStages) {
        const { error } = parseProjectGoal(draft.hours)
        if (error) return error.replace('Цель', 'Уровень')
      }
      if (stagesTotal(this.parsedStages) > MAX_PROJECT_GOAL_HOURS * 60) {
        return `Все уровни вместе — не больше ${MAX_PROJECT_GOAL_HOURS.toLocaleString('ru-RU')} ч`
      }
      return null
    },

    /** Уровень начат, но не дописан: есть только название или только часы. */
    hasUnfinishedStage(): boolean {
      return this.parsedStages.some((stage) => !stage.name || !stage.minutes)
    },
    canAdd(state): boolean {
      return state.form.name.trim() !== '' && !this.formGoalError && !state.submitting
    },
    canSaveEdit(state): boolean {
      return state.editName.trim() !== '' && !this.editGoalError && !this.hasUnfinishedStage && !state.submitting
    },
    activeRows: (): WorkProjectRowView[] => useWorkProjectStore().active.map(toRowView),
    archivedRows: (): WorkProjectRowView[] => useWorkProjectStore().archivedList.map(toRowView),
  },

  actions: {
    async add() {
      if (!this.canAdd) return
      this.submitting = true
      const projects = useWorkProjectStore()
      const saved = await projects.add(this.form.name, parseProjectGoal(this.form.goal).goalMinutes)
      this.submitting = false
      if (!saved) {
        showSaveError(projects.error)
        return
      }
      this.form.name = ''
      this.form.goal = ''
      showToast(`Проект «${saved.name}» добавлен`)
    },

    startEdit(project: WorkProject) {
      this.editingId = project.id
      this.editName = project.name
      this.editGoal = goalToInput(project.goalMinutes)
      this.editStages = project.stages.map((stage) => stageDraft(stage.name, goalToInput(stage.minutes)))
    },

    /** Новый уровень в конец. У первого часы — из общей цели: она и была первым уровнем. */
    addStage() {
      this.editStages.push(stageDraft('', this.editStages.length ? '' : this.editGoal))
    },

    /** Убрали последний уровень — его часы возвращаются в общую цель. */
    removeStage(index: number) {
      const [removed] = this.editStages.splice(index, 1)
      if (removed && !this.editStages.length) this.editGoal = removed.hours
    },

    moveStageUp(index: number) {
      if (index <= 0) return
      const [stage] = this.editStages.splice(index, 1)
      this.editStages.splice(index - 1, 0, stage)
    },

    cancelEdit() {
      this.editingId = null
      this.editName = ''
      this.editGoal = ''
      this.editStages = []
    },

    /** Сохраняет только то, что поменялось: название, цель и/или уровни. */
    async saveEdit() {
      const id = this.editingId
      if (!id || !this.canSaveEdit) return
      const projects = useWorkProjectStore()
      const project = projects.byId(id)
      if (!project) return
      const stages = this.parsedStages
      const goalMinutes = stages.length ? stagesTotal(stages) : parseProjectGoal(this.editGoal).goalMinutes
      const nameChanged = this.editName.trim() !== project.name
      const stagesChanged = !sameStages(stages, project.stages)
      const goalChanged = goalMinutes !== project.goalMinutes

      this.submitting = true
      let ok = true
      if (nameChanged) ok = await projects.rename(id, this.editName)
      if (ok && stagesChanged) {
        ok = stages.length ? await projects.setStages(id, stages) : await projects.clearStages(id, goalMinutes)
      } else if (ok && goalChanged) ok = await projects.setGoal(id, goalMinutes)
      this.submitting = false
      if (!ok) {
        showSaveError(projects.error)
        return
      }
      this.cancelEdit()
    },

    async toggleArchive(project: WorkProject) {
      const projects = useWorkProjectStore()
      const ok = await projects.setArchived(project.id, !project.archived)
      if (!ok) showSaveError(projects.error)
      else showToast(project.archived ? `«${project.name}» снова в списке` : `«${project.name}» в архиве`)
    },

    remove(id: string) {
      if (this.editingId === id) this.cancelEdit()
      useWorkProjectStore().remove(id)
    },
  },
})
