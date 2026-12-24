import type { WorkThresholds } from '@/shared/types/work'
import type { HeroBody, HeroColors, HeroCoat, HeroLook, HeroOutfit, HeroPose, HeroSnapshot, HeroWear } from '../model/types'
import { DRIVE_WINDOW } from './snapshot'

/** Ступени гардероба — проценты аспекта «Доход». Часы работы успеха не дают: они рисуют трудолюбие. */
const WARDROBE_INCOME = [0, 8, 15, 25, 40, 50, 60, 75, 88, 96]

/** % жира → полнота рисунка. Точки по самому пользователю: старт 25,5%, цель 10–15%. */
const FATNESS: [pct: number, fatness: number][] = [
  [8, 0], [12, 0.08], [15, 0.2], [18, 0.36], [20, 0.5], [23, 0.74], [25.5, 0.95], [32, 1.2],
]

const COAT: HeroCoat = { fur: ['#8f5a37', '#5f3822'], belly: '#e2bd8d', bellyShade: '#bf9665' }

const BLACK: HeroColors = ['#2a2d36', '#16181e']
const GRAPHITE: HeroColors = ['#4a505e', '#2f343f']
const NAVY: HeroColors = ['#26365a', '#16213a']
const IVORY: HeroColors = ['#ece7dc', '#bdb5a5']
const CAMEL: HeroColors = ['#b58a5c', '#86623d']
const OLIVE: HeroColors = ['#4d5a48', '#323c2f']
const WINE: HeroColors = ['#5c2230', '#3a141e']
const SKY: HeroColors = ['#bccbe0', '#8d9fba']

interface Clothes {
  wear: HeroWear
  colors: HeroColors[]
}
/** Обычный день и рабочий — по ступеням: от простого чёрного до смокинга. */
const CASUAL: Clothes[] = [
  { wear: 'tee', colors: [BLACK, IVORY, GRAPHITE, OLIVE] },
  { wear: 'tee', colors: [IVORY, BLACK, NAVY, OLIVE] },
  { wear: 'polo', colors: [BLACK, NAVY, IVORY] },
  { wear: 'polo', colors: [IVORY, CAMEL, OLIVE] },
  { wear: 'shirt', colors: [IVORY, SKY, BLACK] },
  { wear: 'shirt', colors: [BLACK, IVORY, OLIVE] },
  { wear: 'blazer', colors: [CAMEL, NAVY] },
  { wear: 'blazer', colors: [GRAPHITE, CAMEL, WINE] },
  { wear: 'blazer', colors: [IVORY, BLACK] },
  { wear: 'suit', colors: [NAVY, BLACK, CAMEL] },
]
const WORK: Clothes[] = [
  { wear: 'longsleeve', colors: [BLACK, GRAPHITE, NAVY] },
  { wear: 'hoodie', colors: [BLACK, GRAPHITE, OLIVE] },
  { wear: 'longsleeve', colors: [CAMEL, NAVY, WINE] },
  { wear: 'shirt', colors: [IVORY, SKY] },
  { wear: 'blazer', colors: [GRAPHITE, NAVY] },
  { wear: 'blazer', colors: [NAVY, CAMEL] },
  { wear: 'suit', colors: [GRAPHITE, NAVY] },
  { wear: 'suit', colors: [NAVY, BLACK] },
  { wear: 'suit', colors: [BLACK, WINE] },
  { wear: 'tuxedo', colors: [BLACK] },
]

const CALM_POSES: HeroPose[] = ['crossed', 'pockets', 'hips']
const RECORD_POSES: HeroPose[] = ['flex', 'crossed', 'thumb']

export function wardrobeStage(income: number): number {
  return Math.max(0, WARDROBE_INCOME.filter((from) => income >= from).length - 1)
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

function outfitOf(snapshot: HeroSnapshot, stage: number): HeroOutfit {
  // Число чередует цвета и позы, чтобы соседние дни не были одинаковыми.
  const seed = Number(snapshot.date.slice(8, 10)) + Number(snapshot.date.slice(5, 7)) * 3
  const pick = <T>(items: readonly T[]): T => items[seed % items.length]
  const isGym = snapshot.trained.length > 0
  const clothes = (snapshot.workMinutesOnDay > 0 ? WORK : CASUAL)[stage]
  const top = isGym ? BLACK : pick(clothes.colors)
  const isRecord = snapshot.isWeightRecord || snapshot.isStrengthRecord
  const isSuit = clothes.wear === 'suit' || clothes.wear === 'tuxedo'

  let pose = snapshot.energy < 0.45 ? 'hang' : pick(isRecord ? RECORD_POSES : CALM_POSES)
  if (isGym && !snapshot.isStrengthRecord) pose = seed % 2 ? 'flex' : 'carry'
  return {
    coat: COAT,
    wear: isGym ? 'tank' : clothes.wear,
    top,
    bottom: isGym ? GRAPHITE : isSuit ? top : top === BLACK ? GRAPHITE : BLACK,
    pose,
    dumbbell: isGym && (pose === 'flex' || pose === 'carry'),
    watch: stage >= 3,
    lashes: false,
    happy: isRecord,
  }
}

function bodyOf(snapshot: HeroSnapshot): HeroBody {
  return { ...snapshot.muscles, fat: fatness(snapshot.bodyFat), energy: snapshot.energy }
}

/** Состояние → внешний вид в городе. */
export function heroLook(snapshot: HeroSnapshot, thresholds: WorkThresholds): HeroLook {
  return {
    body: bodyOf(snapshot),
    outfit: outfitOf(snapshot, wardrobeStage(snapshot.life.aspects.income)),
    scene: {
      workHours: snapshot.workMinutes / 60,
      // Корень: первые недели работы уже заметны, полная сила — «отлично» каждый день.
      drive: Math.sqrt(Math.min(1, snapshot.workMinutesRecent / DRIVE_WINDOW / thresholds.great)),
      lights: Math.min(1, snapshot.workMinutesOnDay / thresholds.top),
      month: Number(snapshot.date.slice(5, 7)),
      life: snapshot.life,
    },
  }
}

/** Только фигура: студия, шорты, одна и та же поза — чтобы сравнивать тело. */
export function heroFigureLook(snapshot: HeroSnapshot): HeroLook {
  return {
    body: bodyOf(snapshot),
    outfit: { coat: COAT, wear: 'shorts', top: BLACK, bottom: ['#5d6678', '#3d4453'], pose: 'flex', dumbbell: false, watch: false, lashes: false, happy: false },
    scene: null,
  }
}
