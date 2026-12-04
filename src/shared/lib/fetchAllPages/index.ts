/** Сколько строк Supabase (PostgREST) отдаёт за один запрос по умолчанию. */
export const SUPABASE_PAGE_SIZE = 1000

interface PageResult<T> {
  data: T[] | null
  error: { message: string } | null
}

/**
 * Загружает все строки постранично. Supabase по умолчанию отдаёт не больше
 * 1000 строк за запрос и молча обрезает остальное — без этого длинная история
 * (дневник питания, тренировки) теряет часть записей.
 *
 * fetchPage получает границы для `.range(from, to)` (включительно). Сортировка
 * запроса должна быть однозначной (с уникальным ключом в конце), иначе строки
 * на стыке страниц могут задвоиться или потеряться.
 */
export async function fetchAllPages<T>(
  fetchPage: (from: number, to: number) => PromiseLike<PageResult<T>>,
  pageSize = SUPABASE_PAGE_SIZE,
): Promise<PageResult<T>> {
  const rows: T[] = []
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await fetchPage(from, from + pageSize - 1)
    if (error) return { data: null, error }
    const page = data ?? []
    rows.push(...page)
    if (page.length < pageSize) return { data: rows, error: null }
  }
}
