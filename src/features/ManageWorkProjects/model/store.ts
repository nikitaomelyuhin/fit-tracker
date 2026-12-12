import { defineStore } from 'pinia'
import { goalProgress, parseProjectGoal, useWorkProjectStore, type WorkProject } from '@/entities/WorkProject'
import { useWorkEntryStore } from '@/entities/WorkEntry'
import { projectColorToken } from '@/shared/config/work'
import { formatHours } from '@/shared/lib/duration'
import { showSaveError, showToast } from '@/shared/lib/toast'
import type { WorkProjectRowView } from './types'

interface State {
  /** Новый проект: название и цель в часах (пусто — без цели). */
  form: { name: string; goal: string }
  /** Проект, который сейчас правят, и черновики имени и цели. */
  editingId: string | null
  editName: string
  editGoal: string
  submitting: boolean
}

function toRowView(project: WorkProject): WorkProjectRowView {
  const totalMinutes = useWorkEntryStore().totalForProject(project.id)
  return {
    project,
    colorToken: projectColorToken(project.color),
    totalMinutes,
    goal: goalProgress(totalMinutes, project.goalMinutes),
  }
}

/** Цель для поля ввода: 2400 → «40», 750 → «12,5»; без цели — пусто. */
function goalToInput(goalMinutes: number | null): string {
  return goalMinutes ? formatHours(goalMinutes) : ''
}

export const useManageWorkProjectsStore = defineStore('manageWorkProjects', {
  state: (): State => ({
    form: { name: '', goal: '' },
    editingId: null,
    editName: '',
    editGoal: '',
    submitting: false,
  }),

  getters: {
    isDirty: (state): boolean =>
      state.form.name.trim() !== '' || state.form.goal.trim() !== '' || state.editingId !== null,
    formGoalError: (state): string | null => parseProjectGoal(state.form.goal).error,
    editGoalError: (state): string | null => (state.editingId ? parseProjectGoal(state.editGoal).error : null),
    canAdd(state): boolean {
      return state.form.name.trim() !== '' && !this.formGoalError && !state.submitting
    },
    canSaveEdit(state): boolean {
      return state.editName.trim() !== '' && !this.editGoalError && !state.submitting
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
    },

    cancelEdit() {
      this.editingId = null
      this.editName = ''
      this.editGoal = ''
    },

    /** Сохраняет только то, что поменялось: название и/или цель. */
    async saveEdit() {
      const id = this.editingId
      if (!id || !this.canSaveEdit) return
      const projects = useWorkProjectStore()
      const project = projects.byId(id)
      if (!project) return
      const goalMinutes = parseProjectGoal(this.editGoal).goalMinutes
      const nameChanged = this.editName.trim() !== project.name
      const goalChanged = goalMinutes !== project.goalMinutes

      this.submitting = true
      let ok = true
      if (nameChanged) ok = await projects.rename(id, this.editName)
      if (ok && goalChanged) ok = await projects.setGoal(id, goalMinutes)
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
