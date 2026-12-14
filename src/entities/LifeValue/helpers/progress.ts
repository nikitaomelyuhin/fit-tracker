import type {
  LifeAspect,
  LifeCheckpoint,
  LifeScaleItem,
  LifeWeightedItem,
} from '@/shared/types/life'
import type { LifeValueReader } from '../model/types'

/** Ключ отметки этапа в базе: «пункт.этап». */
export function stageValueKey(itemKey: string, stageKey: string): string {
  return `${itemKey}.${stageKey}`
}

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value))
}

/** Шкала растёт к цели (подписчики) или убывает (вес 107 → 90). */
function isAscending(checkpoints: LifeCheckpoint[]): boolean {
  return checkpoints[checkpoints.length - 1].value >= checkpoints[0].value
}

/** Значение дошло до точки (с учётом направления шкалы). */
export function reachedCheckpoint(value: number, point: LifeCheckpoint, ascending: boolean): boolean {
  return ascending ? value >= point.value : value <= point.value
}

/**
 * Процент шкалы: на точке — её процент, между точками — плавно. Не задано или
 * не дошло до первой точки — процент первой точки (обычно 0), дальше последней — её процент.
 */
export function scalePercent(value: number | null, checkpoints: LifeCheckpoint[]): number {
  if (!checkpoints.length) return 0
  const first = checkpoints[0]
  const last = checkpoints[checkpoints.length - 1]
  if (value == null || !Number.isFinite(value)) return first.percent
  const ascending = isAscending(checkpoints)
  if (reachedCheckpoint(value, last, ascending)) return last.percent
  if (!reachedCheckpoint(value, first, ascending)) return first.percent

  for (let i = 0; i < checkpoints.length - 1; i += 1) {
    const from = checkpoints[i]
    const to = checkpoints[i + 1]
    if (reachedCheckpoint(value, from, ascending) && !reachedCheckpoint(value, to, ascending)) {
      const share = (value - from.value) / (to.value - from.value)
      return from.percent + (to.percent - from.percent) * share
    }
  }
  return last.percent
}

/** Следующая непройденная точка шкалы; null — пройдены все. */
export function nextCheckpoint(value: number | null, checkpoints: LifeCheckpoint[]): LifeCheckpoint | null {
  if (!checkpoints.length) return null
  const ascending = isAscending(checkpoints)
  return checkpoints.find((point) => point.percent > 0 && (value == null || !reachedCheckpoint(value, point, ascending))) ?? null
}

/** Значение шкалы: из приложения (source), сумма других пунктов (sumOf) или введённое. */
export function scaleValue(item: LifeScaleItem, reader: LifeValueReader): number | null {
  if (item.source) return reader.auto(item.source)
  if (item.sumOf) {
    const parts = item.sumOf.map((key) => reader.number(key)).filter((value): value is number => value != null)
    return parts.length ? parts.reduce((sum, value) => sum + value, 0) : null
  }
  return reader.number(item.key)
}

/** Шкала считается сама (из приложения или суммой) — поля ввода у неё нет. */
export function isComputedScale(item: LifeScaleItem): boolean {
  return Boolean(item.source || item.sumOf)
}

/** Процент пункта 0–100. */
export function itemPercent(item: LifeWeightedItem, reader: LifeValueReader): number {
  switch (item.kind) {
    case 'scale':
      return clampPercent(scalePercent(scaleValue(item, reader), item.checkpoints))
    case 'subjective':
      return clampPercent(reader.number(item.key) ?? 0)
    case 'checklist':
      return clampPercent(
        item.stages
          .filter((stage) => reader.stageDone(item.key, stage.key, stage.initiallyDone))
          .reduce((sum, stage) => sum + stage.percent, 0),
      )
    case 'ladder':
      return clampPercent(
        item.stages
          .filter((stage) => reader.stageDone(item.key, stage.key, stage.initiallyDone))
          .reduce((max, stage) => Math.max(max, stage.percent), 0),
      )
  }
}

/** Пункты аспекта, которые влияют на процент (без справочных цифр). */
export function weightedItems(aspect: LifeAspect): LifeWeightedItem[] {
  return aspect.items.filter((item): item is LifeWeightedItem => item.kind !== 'info')
}

/** Процент аспекта 0–100: сумма «вес пункта × процент пункта». */
export function aspectPercent(aspect: LifeAspect, reader: LifeValueReader): number {
  const total = weightedItems(aspect).reduce((sum, item) => sum + (item.weight * itemPercent(item, reader)) / 100, 0)
  return clampPercent(total)
}

/** Общий процент жизни — среднее по аспектам, все аспекты равны. */
export function lifePercent(aspects: LifeAspect[], reader: LifeValueReader): number {
  if (!aspects.length) return 0
  return aspects.reduce((sum, aspect) => sum + aspectPercent(aspect, reader), 0) / aspects.length
}
