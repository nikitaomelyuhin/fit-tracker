import type { LifeValue, LifeValueRow } from '../model/types'

/** Строка Supabase → доменная модель. numeric приходит то числом, то строкой. */
export function mapLifeValue(row: LifeValueRow): LifeValue {
  return { key: row.key, value: Number(row.value) }
}
