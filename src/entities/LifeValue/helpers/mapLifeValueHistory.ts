import dayjs from 'dayjs'
import type { LifeValueHistoryItem, LifeValueHistoryRow } from '../model/types'

/** Момент изменения → местная дата: в приложении всё считается по дням пользователя. */
export function mapLifeValueHistory(row: LifeValueHistoryRow): LifeValueHistoryItem {
  return {
    key: row.key,
    value: row.value == null ? null : Number(row.value),
    date: dayjs(row.changed_at).format('YYYY-MM-DD'),
  }
}
