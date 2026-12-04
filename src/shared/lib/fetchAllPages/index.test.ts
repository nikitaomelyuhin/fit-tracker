import { describe, expect, it } from 'vitest'
import { fetchAllPages } from './index'

/** Имитация таблицы: отдаёт срез по границам range, как Supabase. */
function tableOf(size: number) {
  const rows = Array.from({ length: size }, (_, index) => index)
  const calls: [number, number][] = []
  const fetchPage = async (from: number, to: number) => {
    calls.push([from, to])
    return { data: rows.slice(from, to + 1), error: null }
  }
  return { rows, calls, fetchPage }
}

describe('fetchAllPages', () => {
  it('собирает строки со всех страниц, а не только первые', async () => {
    const table = tableOf(25)
    const result = await fetchAllPages(table.fetchPage, 10)
    expect(result.data).toEqual(table.rows)
    expect(table.calls).toEqual([
      [0, 9],
      [10, 19],
      [20, 29],
    ])
  })

  it('при ровно полной последней странице делает ещё один запрос и останавливается на пустой', async () => {
    const table = tableOf(20)
    const result = await fetchAllPages(table.fetchPage, 10)
    expect(result.data).toHaveLength(20)
    expect(table.calls).toHaveLength(3)
  })

  it('возвращает ошибку страницы и не отдаёт частичные данные', async () => {
    let call = 0
    const result = await fetchAllPages(async () => {
      call += 1
      return call === 1 ? { data: [1, 2], error: null } : { data: null, error: { message: 'timeout' } }
    }, 2)
    expect(result).toEqual({ data: null, error: { message: 'timeout' } })
  })
})
