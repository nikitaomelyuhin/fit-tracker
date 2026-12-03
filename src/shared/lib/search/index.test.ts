import { describe, expect, it } from 'vitest'
import { toSearchKey } from './index'

describe('toSearchKey', () => {
  it('убирает регистр, пробелы по краям и заменяет «ё» на «е»', () => {
    expect(toSearchKey('  Мёд  ')).toBe('мед')
    expect(toSearchKey('ЁЖИК')).toBe('ежик')
  })

  it('«мед» находится в «Мёд цветочный», а «мёд» — в «Медовик»', () => {
    expect(toSearchKey('Мёд цветочный').includes(toSearchKey('мед'))).toBe(true)
    expect(toSearchKey('Медовик').includes(toSearchKey('мёд'))).toBe(true)
  })
})
