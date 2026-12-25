import { goalProgress } from './goal'
import type { WorkStage, WorkStageProgress } from '../model/types'

/** Сколько всего минут отведено на все уровни. */
export function stagesTotal(stages: WorkStage[]): number {
  return stages.reduce((sum, stage) => sum + stage.minutes, 0)
}

/**
 * Раскладывает часы проекта по уровням сверху вниз: сначала целиком заполняется первый,
 * потом второй и так далее. Часы сверх последнего уровня видны только в общей цели.
 */
export function stageProgress(doneMinutes: number, stages: WorkStage[]): WorkStageProgress[] {
  let left = Math.max(0, doneMinutes)
  let currentFound = false
  const result: WorkStageProgress[] = []
  for (const stage of stages) {
    const progress = goalProgress(Math.min(left, stage.minutes), stage.minutes)
    if (!progress) continue
    left -= progress.doneMinutes
    const current = !currentFound && !progress.reached
    if (current) currentFound = true
    result.push({ name: stage.name, progress, current })
  }
  return result
}
