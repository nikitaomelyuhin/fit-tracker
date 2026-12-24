import { benchOneRepMax, gymWeeksShare, aspectPercent, lifePercent, makeLifeReader } from '@/entities/LifeValue'
import { workLevel } from '@/entities/WorkSettings'
import { LIFE_ASPECTS } from '@/shared/config/life'
import type { ExerciseCategory } from '@/shared/config/exercises'
import { addDays, daysBetween } from '@/shared/lib/date'
import type { LifeAspectKey } from '@/shared/types/life'
import type { HeroLife, HeroMuscle, HeroMuscles, HeroSnapshot, HeroSource, HeroWorkoutSet } from '../model/types'

/** Сглаживание веса, окно энергии, окно силы, окно «в тонусе» — в днях. */
const WEIGHT_WINDOW = 7
const ENERGY_WINDOW = 7
const STRENGTH_WINDOW = 90
const TONE_WINDOW = 28
/** Окно трудолюбия: сколько работал за последний месяц. */
export const DRIVE_WINDOW = 30
/** Сколько подходов на группу дают ~63% объёмной части: примерно год тренировок. */
const VOLUME_SCALE = 500
/** Прирост расчётного максимума, при котором силовая часть полная (+80% к первому результату). */
const STRENGTH_GROWTH = 0.8

const MUSCLES: HeroMuscle[] = ['chest', 'back', 'shoulders', 'arms', 'legs', 'abs']

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

/** Первая дата, за которую есть хоть что-то. */
export function historyStart(source: HeroSource): string {
  const dates = [
    source.weights[0]?.date,
    ...source.workouts.map((set) => set.date),
    ...source.diaryDates,
    ...Object.keys(source.workMinutes),
  ].filter((date): date is string => Boolean(date) && date <= source.today)
  return dates.reduce((min, date) => (date < min ? date : min), source.today)
}

function smoothedWeight(source: HeroSource, date: string): number | null {
  const known = source.weights.filter((row) => row.date <= date)
  if (!known.length) return source.weights[0]?.weight ?? null
  const from = addDays(date, -WEIGHT_WINDOW + 1)
  const recent = known.filter((row) => row.date >= from)
  const rows = recent.length ? recent : known.slice(-1)
  return rows.reduce((sum, row) => sum + row.weight, 0) / rows.length
}

/**
 * Результат подхода для сравнения упражнения с самим собой (Эпли). Без веса —
 * по повторам. Гравитрон пропускаем: там вес помогает, больше — легче.
 */
function setScore(set: HeroWorkoutSet): number | null {
  if (!set.reps || set.reps < 1 || /гравитрон/i.test(set.exercise)) return null
  return (set.weight || 1) * (1 + set.reps / 30)
}

/** Одно упражнение без веса и с весом — разные ряды: иначе первый блин выглядел бы скачком в десять раз. */
const seriesKey = (set: HeroWorkoutSet) => `${set.exercise}|${set.weight ? 'weight' : 'body'}`

/** Лучший прирост среди упражнений группы: лучшее за окно к первому результату. */
function strengthGrowth(sets: HeroWorkoutSet[], from: string): number {
  const first = new Map<string, { date: string; score: number }>()
  const best = new Map<string, number>()
  for (const set of sets) {
    const score = setScore(set)
    if (score == null) continue
    const key = seriesKey(set)
    const start = first.get(key)
    if (!start || set.date < start.date) first.set(key, { date: set.date, score })
    if (set.date >= from) best.set(key, Math.max(best.get(key) ?? 0, score))
  }
  let growth = 0
  for (const [key, score] of best) growth = Math.max(growth, score / first.get(key)!.score - 1)
  return growth
}

/** Мышцы: база + накопленный объём + прирост силы; без тренировок месяц — чуть сдуваются. */
function musclesAt(past: HeroWorkoutSet[], date: string): HeroMuscles {
  const strengthFrom = addDays(date, -STRENGTH_WINDOW)
  const toneFrom = addDays(date, -TONE_WINDOW)
  const recentDays = new Set(past.filter((set) => set.date > toneFrom).map((set) => set.date)).size
  const tone = past.length ? 0.88 + 0.12 * clamp01(recentDays / 6) : 1
  const level = (muscle: HeroMuscle) => {
    const sets = past.filter((set) => set.category === muscle)
    const volume = sets.reduce((sum, set) => sum + (set.sets ?? 0), 0)
    return clamp01(
      (0.25 + 0.45 * (1 - Math.exp(-volume / VOLUME_SCALE)) + 0.3 * clamp01(strengthGrowth(sets, strengthFrom) / STRENGTH_GROWTH)) * tone,
    )
  }
  return Object.fromEntries(MUSCLES.map((muscle) => [muscle, level(muscle)])) as HeroMuscles
}

/**
 * Энергия 0–1: взвешивания, дневник, зал и работа за последние 7 дней. То, что ещё
 * не начинал вести, не считается ни в плюс, ни в минус. Читмил — обычный день дневника.
 */
function energyAt(source: HeroSource, past: HeroWorkoutSet[], date: string): number {
  const weighed = new Set(source.weights.map((row) => row.date))
  const trained = new Set(past.map((set) => set.date))
  const kept = (day: string) => source.diaryDates.has(day) || source.cheatDates.has(day)
  const worked = (day: string) => (source.workMinutes[day] ?? 0) > 0
  // Сегодня ещё идёт: пока пусто, окно заканчивается вчера.
  const isEmptyToday = date === source.today && !weighed.has(date) && !trained.has(date) && !kept(date) && !worked(date)
  const end = isEmptyToday ? addDays(date, -1) : date

  const firstOf = (dates: Iterable<string>) => [...dates].reduce((min, day) => (day < min ? day : min), '9999')
  const part = (weight: number, start: string, has: (day: string) => boolean, perWeek: number) => {
    const length = Math.min(ENERGY_WINDOW, daysBetween(start, end) + 1)
    if (start > end || length <= 0) return null
    let count = 0
    for (let i = 0; i < length; i++) if (has(addDays(end, -i))) count++
    const target = Math.max(1, (perWeek * length) / ENERGY_WINDOW)
    return { weight, score: clamp01(count / target), length }
  }

  const workStart = firstOf(Object.keys(source.workMinutes))
  const work = part(0.35, workStart, worked, 7)
  if (work) {
    let minutes = 0
    for (let i = 0; i < work.length; i++) minutes += source.workMinutes[addDays(end, -i)] ?? 0
    // Половина — за сами дни, половина — за объём: полная при «отлично» в среднем.
    work.score = 0.5 * work.score + 0.5 * clamp01(minutes / work.length / source.thresholds.great)
  }
  const parts = [
    part(0.15, firstOf(weighed), (day) => weighed.has(day), 7),
    part(0.25, firstOf(source.diaryDates), kept, 7),
    part(0.25, firstOf(trained), (day) => trained.has(day), 3),
    work,
  ].filter((item) => item != null)
  const total = parts.reduce((sum, item) => sum + item.weight, 0)
  if (!total) return 0.5
  return 0.15 + 0.85 * (parts.reduce((sum, item) => sum + item.weight * item.score, 0) / total)
}

/**
 * Значения «Жизни» на дату. Введённое в самый первый день заполнения было правдой и
 * раньше — действует с начала; всё, что появилось позже, до своей даты не показываем.
 */
export function lifeValuesAt(source: HeroSource, date: string): Map<string, number> {
  if (!source.lifeHistory.length) return source.lifeNow
  const firstDay = source.lifeHistory.reduce((min, row) => (row.date < min ? row.date : min), '9999')
  const until = date > firstDay ? date : firstDay
  const values = new Map<string, number>()
  for (const row of [...source.lifeHistory].sort((a, b) => a.date.localeCompare(b.date))) {
    if (row.date > until) break
    if (row.value == null) values.delete(row.key)
    else values.set(row.key, row.value)
  }
  return values
}

function lifeAt(
  source: HeroSource,
  past: HeroWorkoutSet[],
  date: string,
  weight: number | null,
  bodyFat: number | null,
  benchMax: number | null,
): HeroLife {
  const reader = makeLifeReader(lifeValuesAt(source, date), {
    weight,
    bodyFat,
    benchE1rm: benchMax,
    gymWeeksShare: past.length ? gymWeeksShare(past.map((set) => set.date), date) : null,
  })
  /** Номер самой высокой пройденной ступени; 0 — ни одной. */
  const ladder = (key: string, stages: string[]) =>
    stages.reduce((level, stage, i) => (reader.stageDone(key, stage) ? i + 1 : level), 0)
  return {
    overall: lifePercent(LIFE_ASPECTS, reader),
    aspects: Object.fromEntries(LIFE_ASPECTS.map((aspect) => [aspect.key, aspectPercent(aspect, reader)])) as Record<LifeAspectKey, number>,
    subscribers: reader.number('media.subscribers') ?? 0,
    team: reader.number('business.team') ?? 0,
    office: reader.stageDone('business.stages', 'office'),
    house: reader.stageDone('living.housing', 'house'),
    car: ladder('living.carMine', ['auto2m', 'q5', 'q8']),
    wifeCar: ladder('living.carWife', ['rx', 'gle', 'cayenne']),
    wife: reader.number('family.wife'),
    child: reader.number('family.child'),
  }
}

function workStreakAt(source: HeroSource, date: string): number {
  const worked = (day: string) => (source.workMinutes[day] ?? 0) > 0
  let day = date === source.today && !worked(date) ? addDays(date, -1) : date
  let streak = 0
  while (worked(day)) {
    streak++
    day = addDays(day, -1)
  }
  return streak
}

/** Группы мышц дня в порядке упражнений: с чего начал — то и главное. */
function trainedOn(sets: HeroWorkoutSet[]): ExerciseCategory[] {
  return [...new Set(sets.map((set) => set.category))]
}

function hasStrengthRecord(past: HeroWorkoutSet[], date: string): boolean {
  const before = new Map<string, number>()
  for (const set of past) {
    const score = setScore(set)
    if (score != null && set.date < date) before.set(seriesKey(set), Math.max(before.get(seriesKey(set)) ?? 0, score))
  }
  return past.some((set) => {
    const previous = before.get(seriesKey(set))
    const score = setScore(set)
    return set.date === date && previous != null && score != null && score > previous
  })
}

/** Всё состояние на дату. Чистая функция: одна и та же дата — один и тот же медведь. */
export function heroSnapshot(source: HeroSource, date: string): HeroSnapshot {
  const past = source.workouts.filter((set) => set.date <= date)
  const today = past.filter((set) => set.date === date)
  const weight = smoothedWeight(source, date)
  const bodyFat = weight == null ? null : source.bodyFatAt(date, weight)
  const benchMax = benchOneRepMax(past, date)
  const workDates = Object.keys(source.workMinutes).filter((day) => day <= date)
  const minutesOnDay = source.workMinutes[date] ?? 0
  const weighing = source.weights.find((row) => row.date === date)
  const before = source.weights.filter((row) => row.date < date)

  return {
    date,
    weight,
    weightLost: weight != null && source.weights.length ? source.weights[0].weight - weight : 0,
    bodyFat,
    benchMax,
    muscles: musclesAt(past, date),
    energy: energyAt(source, past, date),
    workoutDays: new Set(past.map((set) => set.date)).size,
    trained: trainedOn(today),
    diaryDays: [...source.diaryDates].filter((day) => day <= date).length,
    isCheat: source.cheatDates.has(date),
    workMinutes: workDates.reduce((sum, day) => sum + source.workMinutes[day], 0),
    workMinutesRecent: workDates.reduce((sum, day) => (day > addDays(date, -DRIVE_WINDOW) ? sum + source.workMinutes[day] : sum), 0),
    workMinutesOnDay: minutesOnDay,
    workLevelOnDay: workLevel(minutesOnDay, source.thresholds),
    workStreak: workStreakAt(source, date),
    isWeightRecord: weighing != null && before.length > 0 && before.every((row) => row.weight > weighing.weight),
    isStrengthRecord: hasStrengthRecord(past, date),
    life: lifeAt(source, past, date, weight, bodyFat, benchMax),
  }
}
