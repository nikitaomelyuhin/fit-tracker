import type { HeroBody } from '../model/types'

/** Промежуточная фигура между двумя: share 0 — первая, 1 — вторая. */
export function mixBody(from: HeroBody, to: HeroBody, share: number): HeroBody {
  const mix = (key: keyof HeroBody) => from[key] + (to[key] - from[key]) * share
  return {
    fat: mix('fat'),
    energy: mix('energy'),
    chest: mix('chest'),
    back: mix('back'),
    shoulders: mix('shoulders'),
    arms: mix('arms'),
    legs: mix('legs'),
    abs: mix('abs'),
  }
}
