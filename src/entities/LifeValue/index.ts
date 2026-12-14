export { useLifeValueStore, makeLifeReader } from './model/store'
export {
  aspectPercent,
  lifePercent,
  isComputedScale,
  itemPercent,
  nextCheckpoint,
  reachedCheckpoint,
  scalePercent,
  scaleValue,
  stageValueKey,
  weightedItems,
} from './helpers/progress'
export { formatLifeNumber, formatLifePercent } from './helpers/format'
export type { LifeAutoValues, LifeValue, LifeValueChange, LifeValueReader } from './model/types'
