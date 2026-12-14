import { describe, expect, it, vi } from 'vitest'
import { LIFE_ASPECTS } from '@/shared/config/life'
import type { LifeAspect, LifeCheckpoint } from '@/shared/types/life'
import { makeLifeReader } from '../model/store'
import type { LifeAutoValues } from '../model/types'
import { aspectPercent, itemPercent, lifePercent, nextCheckpoint, scalePercent, weightedItems } from './progress'

// Тестируем расчёт, а не сеть: клиент Supabase не нужен.
vi.mock('@/shared/supabase', () => ({ supabase: {} }))

const NO_AUTO: LifeAutoValues = { weight: null, bodyFat: null, benchE1rm: null, gymWeeksShare: null }
const reader = (values: Record<string, number>, auto: Partial<LifeAutoValues> = {}) =>
  makeLifeReader(new Map(Object.entries(values)), { ...NO_AUTO, ...auto })

const aspect = (key: string): LifeAspect => LIFE_ASPECTS.find((item) => item.key === key)!

describe('scalePercent', () => {
  const income: LifeCheckpoint[] = [
    { value: 0, percent: 0 },
    { value: 10, percent: 6 },
    { value: 500, percent: 55 },
  ]

  it('на точке — её процент, между точками — плавно', () => {
    expect(scalePercent(10, income)).toBe(6)
    expect(scalePercent(255, income)).toBeCloseTo(30.5, 5)
  })

  it('не задано — 0, дальше последней точки — её процент', () => {
    expect(scalePercent(null, income)).toBe(0)
    expect(scalePercent(900, income)).toBe(55)
  })

  it('убывающая шкала (вес): чем меньше, тем ближе к цели', () => {
    const weight: LifeCheckpoint[] = [
      { value: 107, percent: 0 },
      { value: 90, percent: 100 },
    ]
    expect(scalePercent(98.5, weight)).toBeCloseTo(50, 5)
    expect(scalePercent(110, weight)).toBe(0)
    expect(scalePercent(88, weight)).toBe(100)
  })
})

describe('nextCheckpoint', () => {
  it('первая непройденная точка с процентом больше нуля', () => {
    const points: LifeCheckpoint[] = [
      { value: 0, percent: 0 },
      { value: 10, percent: 20 },
      { value: 15, percent: 40 },
    ]
    expect(nextCheckpoint(null, points)?.value).toBe(10)
    expect(nextCheckpoint(12, points)?.value).toBe(15)
    expect(nextCheckpoint(15, points)).toBeNull()
  })
})

describe('Конфиг аспектов', () => {
  it('веса пунктов каждого аспекта дают 100', () => {
    for (const item of LIFE_ASPECTS) {
      const total = weightedItems(item).reduce((sum, entry) => sum + entry.weight, 0)
      expect(total, item.title).toBeCloseTo(100, 5)
    }
  })

  it('доли этапов в чек-листах дают 100, лестницы кончаются на 100', () => {
    for (const item of LIFE_ASPECTS.flatMap(weightedItems)) {
      if (item.kind === 'checklist') {
        expect(item.stages.reduce((sum, stage) => sum + stage.percent, 0), item.title).toBe(100)
      }
      if (item.kind === 'ladder') expect(item.stages[item.stages.length - 1].percent, item.title).toBe(100)
      if (item.kind === 'scale') {
        const percents = item.checkpoints.map((point) => point.percent)
        expect(percents, item.title).toEqual([...percents].sort((a, b) => a - b))
        expect(percents[percents.length - 1], item.title).toBe(100)
      }
    }
  })
})

describe('Проценты аспектов', () => {
  it('«Доход»: 500 тыс. своего — половина аспекта, уход с найма добавляет 7%', () => {
    expect(aspectPercent(aspect('income'), reader({ 'income.own': 500 }))).toBeCloseTo(49.5, 5)
    expect(
      aspectPercent(aspect('income'), reader({ 'income.own': 500, 'income.quit.done': 1 })),
    ).toBeCloseTo(56.5, 5)
  })

  it('доход — сумма зарплаты и своего дела', () => {
    expect(aspectPercent(aspect('income'), reader({ 'income.salary': 225, 'income.own': 275 }))).toBeCloseTo(49.5, 5)
    expect(aspectPercent(aspect('income'), reader({ 'income.salary': 225 }))).toBeCloseTo(33.3, 5)
  })

  it('лестница считает по самой высокой пройденной ступени', () => {
    const car = aspect('living').items.find((item) => item.key === 'living.carWife')!
    if (car.kind !== 'ladder') throw new Error('ожидалась лестница')
    expect(itemPercent(car, reader({ 'living.carWife.license': 1, 'living.carWife.rx': 1 }))).toBe(50)
    expect(itemPercent(car, reader({ 'living.carWife.cayenne': 1 }))).toBe(100)
  })

  it('этап «уже сделан на старте» считается, пока его не сняли', () => {
    const housing = aspect('living').items.find((item) => item.key === 'living.housing')!
    if (housing.kind !== 'checklist') throw new Error('ожидался чек-лист')
    expect(itemPercent(housing, reader({}))).toBe(25)
    expect(itemPercent(housing, reader({ 'living.housing.flat': 0 }))).toBe(0)
  })

  it('«Тело» берёт вес и жим из приложения', () => {
    const percent = aspectPercent(aspect('body'), reader({}, { weight: 98.5, benchE1rm: 197.5 }))
    // вес 50% × 15 + жим 100% × 25
    expect(percent).toBeCloseTo(32.5, 5)
  })

  it('субъективный процент обрезается до 0–100', () => {
    expect(aspectPercent(aspect('personality'), reader({ 'personality.speech': 150 }))).toBe(20)
  })

  it('общий процент — среднее по аспектам', () => {
    const all = reader({ 'media.subscribers': 1_000_000 })
    // «Медиа» 100% + «Уровень жизни» 8,75% (квартира уже есть: 25% жилья × вес 35)
    expect(lifePercent(LIFE_ASPECTS, all)).toBeCloseTo((100 + 8.75) / LIFE_ASPECTS.length, 5)
  })
})
