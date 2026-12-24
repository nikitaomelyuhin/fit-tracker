import type { HeroSnapshot } from '@/entities/Hero'
import { formatHours } from '@/shared/lib/duration'
import type { HeroStatRow } from '../model/types'

const FORMAT = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })

interface Metric {
  key: string
  label: string
  unit: string
  read: (snapshot: HeroSnapshot) => number | null
  /** Вес и жир: вниз — хорошо. */
  lowerIsBetter?: boolean
  format?: (value: number) => string
}

const METRICS: Metric[] = [
  { key: 'weight', label: 'Вес', unit: ' кг', read: (s) => s.weight, lowerIsBetter: true },
  { key: 'fat', label: 'Жир', unit: '%', read: (s) => s.bodyFat, lowerIsBetter: true },
  { key: 'bench', label: 'Жим, расчётный максимум', unit: ' кг', read: (s) => s.benchMax },
  { key: 'energy', label: 'Энергия', unit: '%', read: (s) => Math.round(s.energy * 100) },
  { key: 'workouts', label: 'Тренировок', unit: '', read: (s) => s.workoutDays },
  { key: 'work', label: 'Часов работы', unit: '', read: (s) => s.workMinutes, format: formatHours },
  { key: 'recent', label: 'Работа за 30 дней', unit: '', read: (s) => s.workMinutesRecent, format: formatHours },
  { key: 'streak', label: 'Стрик работы', unit: ' дн.', read: (s) => s.workStreak },
  { key: 'diary', label: 'Дней в дневнике', unit: '', read: (s) => s.diaryDays },
  { key: 'life', label: 'Жизнь в целом', unit: '%', read: (s) => Math.round(s.life.overall) },
]

/** Цифры даты и сдвиг к дате сравнения. */
export function statRows(current: HeroSnapshot, other: HeroSnapshot | null): HeroStatRow[] {
  return METRICS.map((metric) => {
    const format = metric.format ?? ((value: number) => FORMAT.format(value))
    const value = metric.read(current)
    const before = other ? metric.read(other) : null
    const row = { key: metric.key, label: metric.label, value: value == null ? '—' : `${format(value)}${metric.unit}` }
    if (value == null || before == null) return { ...row, delta: null, tone: 'neutral' }
    const diff = value - before
    const text = format(Math.abs(diff))
    if (text === format(0)) return { ...row, delta: '0', tone: 'neutral' }
    return {
      ...row,
      delta: `${diff > 0 ? '+' : '−'}${text}`,
      tone: diff > 0 === !metric.lowerIsBetter ? 'good' : 'bad',
    }
  })
}
