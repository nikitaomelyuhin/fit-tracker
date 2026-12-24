import type { HeroBody, HeroOutfit, HeroScene } from '../model/types'

interface FamilyLook {
  x: number
  body: HeroBody
  outfit: HeroOutfit
}

/** Процент из «Семьи» → настроение; не задано — ровное. */
const mood = (percent: number | null) => (percent == null ? 0.6 : 0.25 + 0.75 * (percent / 100))
const isWinter = (month: number) => month === 12 || month <= 2

export function wifeLook(scene: HeroScene): FamilyLook {
  const energy = mood(scene.life.wife)
  return {
    x: -44 + 20 * energy,
    body: { fat: 0.05, energy, chest: 0.1, back: 0, shoulders: 0, arms: 0, legs: 0.1, abs: 0 },
    outfit: {
      coat: { fur: ['#c99a6c', '#9c6f49'], belly: '#f3dcbc', bellyShade: '#dcbb92' },
      wear: 'dress',
      top: isWinter(scene.month) ? ['#7a2a3a', '#531b27'] : ['#24403a', '#172b27'],
      bottom: ['#24262e', '#15161c'],
      pose: 'hang',
      dumbbell: false,
      watch: false,
      lashes: true,
      happy: false,
    },
  }
}

export function childLook(scene: HeroScene): FamilyLook {
  const energy = mood(scene.life.child)
  return {
    x: 52 + 30 * energy,
    body: { fat: 0.3, energy, chest: 0, back: 0, shoulders: 0, arms: 0, legs: 0, abs: 0 },
    outfit: {
      coat: { fur: ['#a9683f', '#7c492b'], belly: '#eccb9c', bellyShade: '#d0a673' },
      wear: isWinter(scene.month) ? 'hoodie' : 'tee',
      top: ['#d9dce3', '#a9aeba'],
      bottom: ['#2c3a57', '#1c273d'],
      pose: energy > 0.8 ? 'thumb' : 'hang',
      dumbbell: false,
      watch: false,
      lashes: false,
      happy: energy > 0.95,
    },
  }
}
