import type { ExerciseCategory } from '@/shared/config/exercises'
import type { WorkLevel } from '@/shared/types/work'
import type { HeroAccessory, HeroLook, HeroOutfit, HeroPose, HeroScene, HeroSnapshot, HeroWear } from '../model/types'

/** Ступени дела — часы за всё время. */
export const WORK_STAGE_HOURS = [0, 25, 100, 300, 600, 900, 1200, 2000, 3500, 5000]

/** % жира → полнота рисунка. Точки по самому пользователю: старт 25,5%, цель 10–15%. */
const FATNESS: [pct: number, fatness: number][] = [
  [8, 0], [12, 0.08], [15, 0.2], [18, 0.36], [20, 0.5], [23, 0.74], [25.5, 0.95], [32, 1.2],
]

const LEVEL_INDEX: Record<WorkLevel, number> = { none: 0, below: 1, min: 2, good: 3, great: 4, top: 5 }

type Colors = [string, string]
const NAVY: Colors = ['#2b3552', '#1d2540']
const DENIM: Colors = ['#4a5f8c', '#36476c']
const SHORTS: Colors[] = [['#3d6fb6', '#2b518c'], ['#4a5568', '#343d4d'], ['#3f8f7f', '#2d6b5f'], ['#b5533f', '#8b3c2d']]

/** Форма для зала — по главной группе мышц дня. */
const GYM_COLORS: Record<ExerciseCategory, Colors> = {
  chest: ['#e2553f', '#b73d2c'],
  back: ['#3f78c9', '#2c579a'],
  shoulders: ['#f0a03a', '#c57d22'],
  arms: ['#8a5bd0', '#6840a6'],
  legs: ['#3f9e6a', '#2b774e'],
  abs: ['#2fa3b0', '#1f7c87'],
  other: ['#6b7690', '#4f5870'],
}

/** Одежда рабочего дня по ступеням дела; внутри ступени чередуется по дням. */
const WORK_WEAR: { wear: HeroWear; colors: Colors[] }[][] = [
  [{ wear: 'tee', colors: [['#8d93a3', '#6f7585'], ['#7fa08a', '#61806c'], ['#b98d6a', '#946c4d']] }],
  [{ wear: 'hoodie', colors: [['#6d57c6', '#523f9f'], ['#3f8f7f', '#2d6b5f'], ['#d0704a', '#a65334']] }],
  [{ wear: 'longsleeve', colors: [['#3f78c9', '#2c579a'], ['#c95468', '#9e3b4d']] }, { wear: 'hoodie', colors: [['#2f3448', '#20243a']] }],
  [{ wear: 'shirt', colors: [['#c9dcf5', '#a3bbda'], ['#f3ded3', '#d3b5a5']] }, { wear: 'sweater', colors: [['#3f8f7f', '#2d6b5f']] }],
  [{ wear: 'shirtTie', colors: [['#f4f0e8', '#d3ccbf'], ['#c9dcf5', '#a3bbda']] }],
  [{ wear: 'blazer', colors: [['#5c7a99', '#435c77'], ['#7a6a5a', '#5c4e41']] }],
  [{ wear: 'blazer', colors: [NAVY] }, { wear: 'suit', colors: [['#59637d', '#424b61']] }],
  [{ wear: 'suit', colors: [NAVY, ['#4b3a5e', '#352843']] }],
  [{ wear: 'suit', colors: [['#23232e', '#14141c'], ['#6a2f3c', '#4b1f2a']] }],
  [{ wear: 'tuxedo', colors: [['#23232e', '#14141c']] }],
]

/** Рекорды бывают часто — радуется по-разному. */
const RECORD_POSES: HeroPose[] = ['cheer', 'flex', 'thumb', 'hips']

export function workStage(hours: number): number {
  return WORK_STAGE_HOURS.filter((from) => hours >= from).length - 1
}

export function fatness(bodyFat: number | null): number {
  if (bodyFat == null) return 0.6
  if (bodyFat <= FATNESS[0][0]) return FATNESS[0][1]
  for (let i = 1; i < FATNESS.length; i++) {
    const [toPct, to] = FATNESS[i]
    const [fromPct, from] = FATNESS[i - 1]
    if (bodyFat <= toPct) return from + ((bodyFat - fromPct) / (toPct - fromPct)) * (to - from)
  }
  return FATNESS[FATNESS.length - 1][1]
}

/** Новогодние недели: 20 декабря — 10 января. */
function isHoliday(date: string): boolean {
  const day = date.slice(5)
  return day >= '12-20' || day <= '01-10'
}

function accessoriesOf(snapshot: HeroSnapshot, stage: number, isGym: boolean, isWork: boolean): HeroAccessory[] {
  const month = Number(snapshot.date.slice(5, 7))
  const result: HeroAccessory[] = []
  if (isGym) {
    result.push('headband')
    if ((snapshot.benchMax ?? 0) >= 120) result.push('belt')
  } else if (isWork) {
    if (snapshot.workMinutesOnDay >= 180) result.push('headphones')
    else if (snapshot.workMinutesOnDay >= 90) result.push('glasses')
  } else if (month === 12 || month <= 2) result.push('scarf')
  if (stage >= 5) result.push('watch')
  if (snapshot.life.overall >= 85) result.push('crown')
  // Колпак — только когда на голове ничего нет.
  else if (isHoliday(snapshot.date) && !result.includes('headband') && !result.includes('headphones')) result.push('santa')
  return result
}

function outfitOf(snapshot: HeroSnapshot, stage: number): HeroOutfit {
  // Число дня чередует цвета, чтобы соседние дни не были одинаковыми.
  const seed = Number(snapshot.date.slice(8, 10)) + Number(snapshot.date.slice(5, 7)) * 3
  const pick = <T>(items: readonly T[]): T => items[seed % items.length]
  const isGym = snapshot.trained.length > 0
  const isWork = !isGym && snapshot.workMinutesOnDay > 0
  const isTop = snapshot.workLevelOnDay === 'top' || snapshot.workLevelOnDay === 'great'
  const isRecord = snapshot.isWeightRecord || snapshot.isStrengthRecord

  let wear: HeroWear = 'shorts'
  let top: Colors = SHORTS[0]
  let bottom: Colors = pick(SHORTS)
  // Обычный день: уставший просто стоит, бодрый — каждый день по-разному.
  let pose: HeroOutfit['pose'] = snapshot.energy < 0.45 ? 'hang' : pick(['hips', 'thumb', 'carry', 'flex'] as const)
  let prop: HeroOutfit['prop'] = pose === 'carry' ? 'mug' : 'none'

  if (isGym) {
    wear = 'tank'
    top = GYM_COLORS[snapshot.trained[0]]
    bottom = ['#2f3448', '#20243a']
    pose = snapshot.isStrengthRecord ? pick(RECORD_POSES) : seed % 3 === 0 ? 'carry' : 'flex'
    prop = pose === 'carry' || pose === 'flex' ? 'dumbbell' : 'none'
  } else if (isWork) {
    const choice = pick(WORK_WEAR[stage])
    wear = choice.wear
    top = pick(choice.colors)
    bottom = stage >= 7 ? top : stage >= 4 ? NAVY : DENIM
    if (snapshot.workLevelOnDay === 'below') {
      pose = 'carry'
      prop = 'mug'
    } else if (isTop) pose = 'cheer'
    else if (snapshot.life.aspects.personality >= 30 && seed % 4 === 0) {
      pose = 'carry'
      prop = 'mic'
    } else pose = 'laptop'
  }
  // Читмил — просто пончик в лапе, что бы ещё ни было в этот день.
  if (snapshot.isCheat) {
    pose = 'carry'
    prop = 'donut'
  } else if (snapshot.isWeightRecord && !isGym && !isWork) {
    pose = pick(RECORD_POSES)
    prop = 'none'
  }

  return {
    wear,
    top,
    bottom,
    pose,
    prop,
    accessories: accessoriesOf(snapshot, stage, isGym, isWork),
    happy: snapshot.isCheat || isRecord,
    sparkles: isRecord || isTop,
  }
}

/** Состояние → внешний вид. */
export function heroLook(snapshot: HeroSnapshot): HeroLook {
  const workHours = snapshot.workMinutes / 60
  const stage = workStage(workHours)
  const scene: HeroScene = {
    stage,
    workHours,
    screen: LEVEL_INDEX[snapshot.workLevelOnDay],
    workoutDays: snapshot.workoutDays,
    benchMax: snapshot.benchMax,
    diaryDays: snapshot.diaryDays,
    weightLost: snapshot.weightLost,
    workStreak: snapshot.workStreak,
    energy: snapshot.energy,
    month: Number(snapshot.date.slice(5, 7)),
    isHoliday: isHoliday(snapshot.date),
    life: snapshot.life,
  }
  return {
    body: { ...snapshot.muscles, fat: fatness(snapshot.bodyFat), energy: snapshot.energy },
    outfit: outfitOf(snapshot, stage),
    scene,
  }
}

/** Наряд «только тело» — чтобы сравнивать фигуру без одежды и дел дня. */
export const BODY_OUTFIT: HeroOutfit = {
  wear: 'shorts',
  top: SHORTS[0],
  bottom: SHORTS[0],
  pose: 'flex',
  prop: 'none',
  accessories: [],
  happy: false,
  sparkles: false,
}
