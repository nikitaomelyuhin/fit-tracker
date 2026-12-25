import { describe, expect, it } from 'vitest'
import { nextProjectColor } from './nextProjectColor'
import type { WorkProject } from '../model/types'

function project(color: number | null, archived = false): WorkProject {
  return { id: `p${color}`, name: `p${color}`, color, archived, goalMinutes: null, stages: [] }
}

describe('цвет нового проекта', () => {
  it('берёт первый свободный цвет по порядку палитры', () => {
    expect(nextProjectColor([])).toBe(0)
    expect(nextProjectColor([project(0), project(1)])).toBe(2)
    expect(nextProjectColor([project(0), project(2)])).toBe(1)
  })

  it('цвет архивного проекта считается свободным', () => {
    expect(nextProjectColor([project(0, true), project(1)])).toBe(0)
  })

  it('все 8 заняты — серый, а не повтор', () => {
    const all = Array.from({ length: 8 }, (_, color) => project(color))
    expect(nextProjectColor(all)).toBeNull()
  })
})
