import { describe, expect, it } from 'vitest'
import type { HeroSource } from '../model/types'
import { drawBear } from './drawBear'
import { drawScene } from './drawScene'
import { fatness, heroLook, wardrobeStage } from './look'
import { heroSnapshot, historyStart, lifeValuesAt } from './snapshot'

function source(patch: Partial<HeroSource> = {}): HeroSource {
  return {
    today: '2026-12-24',
    weights: [
      { date: '2026-08-30', weight: 107 },
      { date: '2026-12-22', weight: 96.4 },
      { date: '2026-12-23', weight: 96.2 },
    ],
    bodyFatAt: (_date, weight) => (weight > 100 ? 25.5 : 18.7),
    workouts: [
      { date: '2026-08-29', exercise: 'Жим лёжа', category: 'chest', weight: 90, sets: 3, reps: 6 },
      { date: '2026-12-06', exercise: 'Жим лёжа', category: 'chest', weight: 107.5, sets: 3, reps: 7 },
      { date: '2026-12-06', exercise: 'Скручивания', category: 'abs', weight: null, sets: 3, reps: 15 },
    ],
    diaryDates: new Set(['2026-12-21', '2026-12-22', '2026-12-23']),
    cheatDates: new Set(['2026-12-20']),
    workMinutes: { '2026-12-21': 60, '2026-12-22': 190, '2026-12-23': 110 },
    thresholds: { min: 60, good: 120, great: 240, top: 360 },
    lifeHistory: [],
    lifeNow: new Map(),
    ...patch,
  }
}

describe('heroSnapshot', () => {
  it('в прошлом видит только то, что тогда уже было', () => {
    const past = heroSnapshot(source(), '2026-09-01')
    expect(past).toMatchObject({ weight: 107, weightLost: 0, bodyFat: 25.5, workoutDays: 1, workMinutes: 0, diaryDays: 0, benchMax: 107.5 })
    const now = heroSnapshot(source(), '2026-12-23')
    expect(now).toMatchObject({ workoutDays: 2, workMinutes: 360, workMinutesRecent: 360, diaryDays: 3, benchMax: 132.5, isWeightRecord: true })
    expect(now.weight).toBeCloseTo(96.3)
  })

  it('грудь растёт от жима, спина без тренировок — нет', () => {
    const before = heroSnapshot(source(), '2026-09-01').muscles
    const after = heroSnapshot(source(), '2026-12-07').muscles
    expect(after.chest).toBeGreaterThan(before.chest)
    expect(after.back).toBeCloseTo(before.back)
  })

  it('первый блин в упражнении без веса — не рекорд и не скачок мышц', () => {
    const sets = [
      { date: '2026-11-01', exercise: 'Гиперэкстензия', category: 'legs' as const, weight: 0, sets: 4, reps: 20 },
      { date: '2026-11-08', exercise: 'Гиперэкстензия', category: 'legs' as const, weight: 10, sets: 4, reps: 18 },
    ]
    const snapshot = heroSnapshot(source({ workouts: sets }), '2026-11-08')
    expect(snapshot.isStrengthRecord).toBe(false)
    expect(snapshot.muscles.legs).toBeLessThan(0.3)
  })

  it('рекорд в зале — только в день, когда результат побит', () => {
    expect(heroSnapshot(source(), '2026-08-29').isStrengthRecord).toBe(false)
    expect(heroSnapshot(source(), '2026-12-06').isStrengthRecord).toBe(true)
    expect(heroSnapshot(source(), '2026-12-07').isStrengthRecord).toBe(false)
  })

  it('пустое сегодня не роняет энергию и стрик, читмил не хуже дня с дневником', () => {
    const today = heroSnapshot(source(), '2026-12-24')
    const yesterday = heroSnapshot(source(), '2026-12-23')
    expect(today.energy).toBeCloseTo(yesterday.energy)
    expect(today.workStreak).toBe(3)
    const logged = source({ cheatDates: new Set(), diaryDates: new Set(['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23']) })
    expect(heroSnapshot(logged, '2026-12-23').energy).toBeCloseTo(yesterday.energy)
  })

  it('начало истории — самая ранняя запись', () => {
    expect(historyStart(source())).toBe('2026-08-29')
    expect(historyStart(source({ weights: [], workouts: [], diaryDates: new Set(), workMinutes: {} }))).toBe('2026-12-24')
  })
})

describe('lifeValuesAt', () => {
  const history = [
    { date: '2026-12-14', key: 'family.wife', value: 100 },
    { date: '2027-02-01', key: 'media.subscribers', value: 1000 },
    { date: '2027-03-01', key: 'media.subscribers', value: null },
  ]
  it('первый день заполнения действует и раньше, поздние — только со своей даты', () => {
    const at = (date: string) => Object.fromEntries(lifeValuesAt(source({ lifeHistory: history }), date))
    expect(at('2026-09-01')).toEqual({ 'family.wife': 100 })
    expect(at('2027-02-01')).toEqual({ 'family.wife': 100, 'media.subscribers': 1000 })
    expect(at('2027-03-01')).toEqual({ 'family.wife': 100 })
  })
  it('без истории — текущие значения', () => {
    const now = new Map([['family.wife', 80]])
    expect(lifeValuesAt(source({ lifeNow: now }), '2026-09-01')).toBe(now)
  })
})

describe('облик', () => {
  it('гардероб — от дохода, часы работы его не меняют; полнота', () => {
    expect([0, 7.9, 8, 33, 60, 100].map(wardrobeStage)).toEqual([0, 0, 1, 3, 6, 9])
    const day = heroSnapshot(source(), '2026-12-23')
    const idle = heroLook(day, source().thresholds)
    const busy = heroLook({ ...day, workMinutes: 5000 * 60, workMinutesRecent: 7200 }, source().thresholds)
    expect(busy.outfit).toEqual(idle.outfit)
    expect(busy.scene!.drive).toBe(1)
    expect(fatness(5)).toBe(0)
    expect(fatness(20)).toBe(0.5)
    expect(fatness(19)).toBeLessThan(fatness(19.2))
  })

  it('рисунок без битых чисел на краях: пусто, худой с мышцами, максимум', () => {
    const base = heroSnapshot(source(), '2026-12-23')
    const empty = heroSnapshot(source({ weights: [], workouts: [], diaryDates: new Set(), workMinutes: {} }), '2026-12-24')
    const max = {
      ...base,
      bodyFat: 5,
      benchMax: 220,
      weightLost: 40,
      energy: 1,
      workoutDays: 2000,
      diaryDays: 4000,
      workMinutes: 9000 * 60,
      workMinutesRecent: 9000,
      workStreak: 3000,
      life: { ...base.life, overall: 100, aspects: { ...base.life.aspects, income: 100, business: 100 }, subscribers: 5_000_000, team: 100, car: 3, wifeCar: 3, wife: 0, child: 100, house: true },
    }
    for (const snapshot of [base, empty, max, { ...max, energy: 0, bodyFat: 45 }]) {
      const look = heroLook(snapshot, source().thresholds)
      expect(drawScene(look.scene!) + drawBear(look.body, look.outfit)).not.toMatch(/NaN|undefined|Infinity/)
    }
  })
})
