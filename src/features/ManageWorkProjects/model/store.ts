import { defineStore } from 'pinia'
import { useWorkProjectStore, type WorkProject } from '@/entities/WorkProject'
import { useWorkEntryStore } from '@/entities/WorkEntry'
import { projectColorToken } from '@/shared/config/work'
import { showSaveError, showToast } from '@/shared/lib/toast'
import type { WorkProjectRowView } from './types'

interface State {
  form: { name: string }
  /** Проект, который сейчас переименовывают, и черновик нового имени. */
  editingId: string | null
  editName: string
  submitting: boolean
}

function toRowView(project: WorkProject): WorkProjectRowView {
  return {
    project,
    colorToken: projectColorToken(project.color),
    totalMinutes: useWorkEntryStore().totalForProject(project.id),
  }
}

export const useManageWorkProjectsStore = defineStore('manageWorkProjects', {
  state: (): State => ({ form: { name: '' }, editingId: null, editName: '', submitting: false }),

  getters: {
    isDirty: (state): boolean => state.form.name.trim() !== '' || state.editingId !== null,
    canAdd: (state): boolean => state.form.name.trim() !== '' && !state.submitting,
    activeRows: (): WorkProjectRowView[] => useWorkProjectStore().active.map(toRowView),
    archivedRows: (): WorkProjectRowView[] => useWorkProjectStore().archivedList.map(toRowView),
  },

  actions: {
    async add() {
      if (!this.canAdd) return
      this.submitting = true
      const projects = useWorkProjectStore()
      const saved = await projects.add(this.form.name)
      this.submitting = false
      if (!saved) {
        showSaveError(projects.error)
        return
      }
      this.form.name = ''
      showToast(`Проект «${saved.name}» добавлен`)
    },

    startEdit(project: WorkProject) {
      this.editingId = project.id
      this.editName = project.name
    },

    cancelEdit() {
      this.editingId = null
      this.editName = ''
    },

    async saveEdit() {
      const id = this.editingId
      if (!id) return
      const projects = useWorkProjectStore()
      if (this.editName.trim() === projects.byId(id)?.name) {
        this.cancelEdit()
        return
      }
      this.submitting = true
      const ok = await projects.rename(id, this.editName)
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
