/**
 * Раздел «Жизнь»: аспекты жизни → пункты. Процент пункта 0–100, процент аспекта —
 * сумма «вес пункта × процент пункта», веса пунктов в аспекте дают 100.
 */

/** Значения, которые подтягиваются из других разделов приложения, а не вводятся руками. */
export type LifeAutoSource = 'weight' | 'bodyFat' | 'benchE1rm' | 'gymWeeksShare'

/** Контрольная точка шкалы: при значении value пункт выполнен на percent. */
export interface LifeCheckpoint {
  value: number
  percent: number
  /** Подпись точки, если число с единицей читается плохо («1 млн ₽» вместо «1000 тыс. ₽»). */
  label?: string
}

/** Этап: отмечается «сделано / нет». */
export interface LifeStage {
  key: string
  title: string
  /**
   * В чек-листе — доля пункта, которую даёт этап (доли в сумме 100).
   * В лестнице — уровень пункта, когда этап пройден (берётся самый высокий пройденный).
   */
  percent: number
  /** Сделано уже на старте — пока в базе нет отметки, этап считается пройденным. */
  initiallyDone?: boolean
}

interface LifeItemBase {
  key: string
  title: string
  /** Вес пункта в аспекте (сумма весов аспекта — 100). */
  weight: number
  /** Короткое пояснение под пунктом: как считается. */
  hint?: string
}

/** Числовая цель: процент между контрольными точками считается плавно. */
export interface LifeScaleItem extends LifeItemBase {
  kind: 'scale'
  unit: string
  /** По возрастанию процента. Значения могут и убывать (вес: 107 → 90). */
  checkpoints: LifeCheckpoint[]
  /** Значение берётся из приложения — руками не вводится. */
  source?: LifeAutoSource
  /** Значение — сумма введённых пунктов с этими ключами (доход = зарплата + своё дело). */
  sumOf?: string[]
}

/** Процент по ощущениям, 0–100. */
export interface LifeSubjectiveItem extends LifeItemBase {
  kind: 'subjective'
}

/** Набор этапов, каждый даёт свою долю. */
export interface LifeChecklistItem extends LifeItemBase {
  kind: 'checklist'
  stages: LifeStage[]
}

/** Ступени по порядку: процент — по самой высокой пройденной. */
export interface LifeLadderItem extends LifeItemBase {
  kind: 'ladder'
  stages: LifeStage[]
}

/** Справочная цифра рядом с аспектом — на процент не влияет. */
export interface LifeInfoItem {
  kind: 'info'
  key: string
  title: string
  unit: string
  hint?: string
}

export type LifeWeightedItem = LifeScaleItem | LifeSubjectiveItem | LifeChecklistItem | LifeLadderItem
export type LifeItem = LifeWeightedItem | LifeInfoItem

export type LifeAspectKey = 'income' | 'media' | 'personality' | 'body' | 'family' | 'living' | 'business'

export interface LifeAspect {
  key: LifeAspectKey
  title: string
  /** Конечная точка аспекта — как будет выглядеть, когда он закрыт. */
  vision: string
  items: LifeItem[]
}
