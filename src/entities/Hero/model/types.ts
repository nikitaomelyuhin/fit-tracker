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
  trips: number
  office: boolean
  house: boolean
  renovated: boolean
  /** Моя машина: 0 — старая, 1–3 — ступени. */
  car: number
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
  | 'shorts' | 'tank' | 'tee' | 'longsleeve' | 'hoodie' | 'sweater' | 'shirt' | 'shirtTie' | 'blazer' | 'suit' | 'tuxedo'
export type HeroPose = 'hang' | 'hips' | 'thumb' | 'flex' | 'cheer' | 'carry' | 'laptop'
export type HeroProp = 'none' | 'dumbbell' | 'donut' | 'mug' | 'mic'
export type HeroAccessory = 'headband' | 'glasses' | 'headphones' | 'scarf' | 'belt' | 'santa' | 'crown' | 'watch'

/** Плавная часть облика — между датами перетекает. */
export interface HeroBody extends HeroMuscles {
  fat: number
  energy: number
}

export interface HeroOutfit {
  wear: HeroWear
  /** Основной цвет верха и тень к нему. */
  top: [string, string]
  bottom: [string, string]
  pose: HeroPose
  prop: HeroProp
  accessories: HeroAccessory[]
  happy: boolean
  sparkles: boolean
}

/** Комната: вещи копятся от данных. */
export interface HeroScene {
  /** Ступень дела 0–9 по часам за всё время. */
  stage: number
  workHours: number
  /** 0–5: насколько горит экран в этот день (уровень рабочего дня). */
  screen: number
  workoutDays: number
  benchMax: number | null
  diaryDays: number
  weightLost: number
  workStreak: number
  energy: number
  month: number
  isHoliday: boolean
  life: HeroLife
}

export interface HeroLook {
  body: HeroBody
  outfit: HeroOutfit
  scene: HeroScene
}
