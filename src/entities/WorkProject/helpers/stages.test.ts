import { describe, expect, it } from 'vitest'
import { mapWorkProject } from './mapWorkProject'
import { stageProgress, stagesTotal } from './stages'

const STAGES = [
  { name: 'Начало', minutes: 50 * 60 },
  { name: 'Средний', minutes: 100 * 60 },
  { name: 'Топ', minutes: 200 * 60 },
]

describe('Уровни проекта', () => {
  it('часы заполняют уровни по порядку', () => {
    const rows = stageProgress(80 * 60, STAGES)
    expect(rows.map((row) => row.progress.doneMinutes / 60)).toEqual([50, 30, 0])
    expect(rows.map((row) => row.progress.reached)).toEqual([true, false, false])
    expect(rows.map((row) => row.current)).toEqual([false, true, false])
  })

  it('ровно на границе уровень пройден, текущим становится следующий', () => {
    expect(stageProgress(50 * 60, STAGES).map((row) => row.current)).toEqual([false, true, false])
  })

  it('всё пройдено — текущего уровня нет, лишние часы никуда не лезут', () => {
    const rows = stageProgress(1000 * 60, STAGES)
    expect(rows.every((row) => row.progress.reached && !row.current)).toBe(true)
    expect(rows[2].progress.doneMinutes).toBe(200 * 60)
  })

  it('цель проекта с уровнями — их сумма; без колонки stages всё как раньше', () => {
    const row = { id: 'a', name: 'Речь', color: 0, archived: false, goal_minutes: 60 }
    expect(stagesTotal(STAGES)).toBe(350 * 60)
    expect(mapWorkProject({ ...row, stages: STAGES }).goalMinutes).toBe(350 * 60)
    expect(mapWorkProject(row)).toMatchObject({ goalMinutes: 60, stages: [] })
  })
})
