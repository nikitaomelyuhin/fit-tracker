import { WORK_PROJECT_COLOR_COUNT } from '@/shared/config/work'
import type { WorkProject } from '../model/types'

/**
 * Первый свободный цвет среди активных проектов — по порядку палитры, без повторов:
 * цвет закрепляется за проектом и не меняется, когда другие проекты добавляют или
 * убирают. Все 8 заняты — null (проект будет серым), а не девятый «похожий» цвет.
 */
export function nextProjectColor(projects: WorkProject[]): number | null {
  const taken = new Set(projects.filter((project) => !project.archived).map((project) => project.color))
  for (let color = 0; color < WORK_PROJECT_COLOR_COUNT; color++) {
    if (!taken.has(color)) return color
  }
  return null
}
