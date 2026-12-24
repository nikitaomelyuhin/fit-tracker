import type { ExerciseCategory } from '@/shared/config/exercises'
import type { LifeAspectKey } from '@/shared/types/life'
import type { WorkLevel, WorkThresholds } from '@/shared/types/work'

/** Группы мышц медведя; каждая растёт от своих упражнений. 0 — без мышц, 1 — максимум. */
export type HeroMuscle = 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'abs'
export type HeroMuscles = Record<HeroMuscle, number>

export interface HeroWorkoutSet {
  date: string
  exercise: string
  category: ExerciseCategory
  weight: number | null
  sets: number | null
  reps: number | null
}

/** Значение пункта «Жизни», действующее с этой даты; null — убрано. */
export interface HeroLifeChange {
  date: string
  key: string
  value: number | null
}

/** Все данные приложения, из которых считается медведь на любую дату. */
export interface HeroSource {
  today: string
  /** По возрастанию даты. */
  weights: { date: string; weight: number }[]
  bodyFatAt: (date: string, weight: number) => number | null
  /** В порядке выполнения внутри дня. */
  workouts: HeroWorkoutSet[]
  diaryDates: Set<string>
  cheatDates: Set<string>
  workMinutes: Record<string, number>
  thresholds: WorkThresholds
  lifeHistory: HeroLifeChange[]
  /** Текущие значения «Жизни» — если истории изменений нет. */
  lifeNow: Map<string, number>
}

export interface HeroLife {
  overall: number
  aspects: Record<LifeAspectKey, number>
  subscribers: number
  team: number
  office: boolean
  house: boolean
  /** Моя машина: 0 — нынешняя, 1–3 — ступени. */
  car: number
  /** Машина жены: 0 — нет, 1–3 — ступени. */
  wifeCar: number
  /** Проценты из «Семьи»; null — не задано. */
  wife: number | null
  child: number | null
}

/** Состояние на дату: только факты и посчитанное из них, без внешнего вида. */
export interface HeroSnapshot {
  date: string
  /** Средний вес за последние 7 дней взвешиваний. */
  weight: number | null
  weightLost: number
  bodyFat: number | null
  benchMax: number | null
  muscles: HeroMuscles
  /** 0–1: насколько ровно шли последние 7 дней. */
  energy: number
  workoutDays: number
  /** Группы мышц тренировки этого дня; пусто — тренировки не было. */
  trained: ExerciseCategory[]
  diaryDays: number
  isCheat: boolean
  workMinutes: number
  /** За последние 30 дней. */
  workMinutesRecent: number
  workMinutesOnDay: number
  workLevelOnDay: WorkLevel
  workStreak: number
  /** Самый низкий вес с начала — именно в этот день. */
  isWeightRecord: boolean
  /** В этот день побит результат в каком-то упражнении. */
  isStrengthRecord: boolean
  life: HeroLife
}

export type HeroWear =
  | 'shorts' | 'tank' | 'tee' | 'polo' | 'longsleeve' | 'hoodie' | 'shirt' | 'blazer' | 'suit' | 'tuxedo' | 'dress'
export type HeroPose = 'hang' | 'hips' | 'thumb' | 'flex' | 'crossed' | 'pockets' | 'carry'

/** Цвет и тень к нему. */
export type HeroColors = readonly [string, string]

/** Масть: у него, жены и сына разная. */
export interface HeroCoat {
  fur: HeroColors
  belly: string
  bellyShade: string
}

/** Плавная часть облика — между датами перетекает. */
export interface HeroBody extends HeroMuscles {
  fat: number
  energy: number
}

export interface HeroOutfit {
  coat: HeroCoat
  wear: HeroWear
  top: HeroColors
  bottom: HeroColors
  pose: HeroPose
  dumbbell: boolean
  watch: boolean
  /** Ресницы и украшения — у жены. */
  lashes: boolean
  /** Широкая улыбка вместо полуулыбки. */
  happy: boolean
}

/** Город вокруг: вещей мало, каждая крупная и что-то значит. */
export interface HeroScene {
  /** Трудолюбие: часы работы за всё время складывают постамент. */
  workHours: number
  /** Трудолюбие 0–1: работа за последние 30 дней — сияние за спиной. */
  drive: number
  /** 0–1: сколько его окон горит — по работе этого дня. */
  lights: number
  month: number
  life: HeroLife
}

export interface HeroLook {
  body: HeroBody
  outfit: HeroOutfit
  /** null — студия без города: только фигура. */
  scene: HeroScene | null
}
