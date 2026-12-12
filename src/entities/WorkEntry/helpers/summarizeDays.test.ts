import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_WORK_THRESHOLDS } from '@/shared/config/work'
import { datesInRange } from '@/shared/lib/date'
import { summarizeDays } from './summarizeDays'

// Тестируем расчёты, а не сеть: клиент Supabase не нужен.
vi.mock('@/shared/supabase', () => ({ supabase: {} }))

const T = DEFAULT_WORK_THRESHOLDS // 60 / 120 / 240 / 360
const WEEK = datesInRange('2026-12-07', '2026-12-13') // пн → вс

describe('сводка по дням (цели недели)', () => {
  it('пропущенный прошедший день — ноль в среднем, а не «нет данных»', () => {
    const minutes = { '2026-12-07': 120, '2026-12-09': 240 } // вт пропущен
    const summary = summarizeDays(minutes, WEEK, T, '2026-12-10') // четверг, пока пусто
    expect(summary.totalMinutes).toBe(360)
    expect(summary.countedDays).toBe(3) // пн, вт, ср; пустой сегодняшний чт не в счёт
    expect(summary.averageMinutes).toBe(120)
  })

  it('сегодня с записями уже идёт в среднее', () => {
    const summary = summarizeDays({ '2026-12-07': 60, '2026-12-08': 60 }, WEEK, T, '2026-12-08')
    expect(summary.countedDays).toBe(2)
    expect(summary.averageMinutes).toBe(60)
  })

  it('считает дни с минимумом и топ-дни по шкале', () => {
    const minutes = {
      '2026-12-07': 30, // ниже минимума — день активный, но минимум не взят
      '2026-12-08': 60, // ровно минимум
      '2026-12-09': 400, // топ
      '2026-12-10': 360, // топ (порог включительно)
    }
    const summary = summarizeDays(minutes, WEEK, T, '2026-12-14') // неделя уже закончилась
    expect(summary.activeDays).toBe(4)
    expect(summary.daysAtMin).toBe(3)
    expect(summary.topDays).toBe(2)
    expect(summary.countedDays).toBe(7)
  })

  it('будущие дни недели не учитываются', () => {
    const summary = summarizeDays({ '2026-12-07': 120, '2026-12-12': 300 }, WEEK, T, '2026-12-07')
    expect(summary.totalMinutes).toBe(120)
    expect(summary.countedDays).toBe(1)
  })

  it('пустой период', () => {
    expect(summarizeDays({}, [], T, '2026-12-12').averageMinutes).toBe(0)
  })
})
