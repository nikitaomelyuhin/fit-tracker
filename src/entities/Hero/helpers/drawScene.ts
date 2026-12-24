import type { HeroScene } from '../model/types'
import { drawBear } from './drawBear'
import { drawCar, MY_CARS, WIFE_CARS } from './drawCar'
import { childLook, wifeLook } from './family'
import { circle, gradient, line, mixColor, nextClipId, rect } from './svg'

export const SCENE = { x: 0, y: 72, width: 690, height: 528 }
const BOTTOM = SCENE.y + SCENE.height
/** Где кончается город и начинается площадка; где стоит машина. */
const HORIZON = 452
const CAR_GROUND = 508
/** Где стоит герой. */
const HERO_X = 352
const HERO_GROUND = 562

/** Свет над городом по «Жизни в целом»: небо сверху, в середине, у горизонта, дальние и ближние дома, площадка. */
type Light = [string, string, string, string, string, string]
const LIGHTS: { life: number; light: Light }[] = [
  { life: 0, light: ['#33415e', '#6f7f9c', '#d9b9a4', '#66748f', '#465370', '#3d4457'] },
  { life: 20, light: ['#2f4a78', '#6d93bf', '#f0cfae', '#6b85a8', '#445f86', '#414b61'] },
  { life: 35, light: ['#2b5690', '#74a8d6', '#f7dcb8', '#7396bd', '#456c98', '#465268'] },
  { life: 55, light: ['#38406f', '#c07f7c', '#ffc988', '#8b6a80', '#5a4766', '#473f54'] },
  { life: 75, light: ['#1d1f45', '#6a3f74', '#f29a6c', '#54406e', '#352c54', '#332d45'] },
  { life: 95, light: ['#0a0d22', '#1c2350', '#5b4a86', '#262c55', '#171c3c', '#1f2236'] },
]

function lightAt(life: number): Light {
  const last = LIGHTS[LIGHTS.length - 1]
  if (life >= last.life) return last.light
  const next = LIGHTS.findIndex((item) => item.life > life)
  const from = LIGHTS[next - 1]
  const share = (life - from.life) / (LIGHTS[next].life - from.life)
  return from.light.map((color, i) => mixColor(color, LIGHTS[next].light[i], share)) as Light
}

/** Постоянная «случайность»: один и тот же город при каждой отрисовке. */
const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1) * 43758.5453
  return value - Math.floor(value)
}

function drawSky(light: Light, life: number): string {
  const sky = gradient([[0, light[0]], [0.6, light[1]], [1, light[2]]])
  const night = Math.min(1, Math.max(0, (life - 58) / 37))
  let out = sky.def + rect(0, 0, SCENE.width, HORIZON, sky.fill)
  for (let i = 0; i < 40 && night > 0; i++) {
    out += `<circle cx="${(noise(i + 1) * SCENE.width).toFixed(0)}" cy="${(72 + noise(i + 60) * 220).toFixed(0)}" r="${(0.6 + noise(i + 9)).toFixed(1)}" fill="#fff" opacity="${(night * (0.35 + 0.6 * noise(i + 30))).toFixed(2)}"/>`
  }
  const glow = nextClipId()
  out += `<radialGradient id="${glow}"><stop offset="0" stop-color="#fff1d0" stop-opacity=".75"/><stop offset="1" stop-color="#fff1d0" stop-opacity="0"/></radialGradient><ellipse cx="340" cy="${HORIZON - 20}" rx="330" ry="170" fill="url(#${glow})" opacity="${(1 - night * 0.7).toFixed(2)}"/>`
  return out
}

function drawSkyline(light: Light): string {
  let out = ''
  for (const [layer, color, base, spread, step] of [[0, light[3], 60, 90, 38], [1, light[4], 34, 66, 52]] as const) {
    for (let x = -10, i = 0; x < SCENE.width; i++) {
      const width = step * (0.7 + 0.6 * noise(i + layer * 50))
      const height = base + spread * noise(i * 3 + 7 + layer * 90)
      out += rect(x, HORIZON - height, width + 1, height, layer ? color : mixColor(color, light[2], 0.35))
      if (layer) {
        for (let y = HORIZON - height + 9; y < HORIZON - 8; y += 11)
          for (let wx = x + 6; wx < x + width - 6; wx += 10) if (noise(wx * 1.3 + y) > 0.72) out += rect(wx, y, 3.5, 4.5, '#ffdf9e').replace('/>', ' opacity=".7"/>')
      }
      x += width + (layer ? 5 : 0)
    }
  }
  return out
}

/** Экран канала: рамка — по рубежам подписчиков. */
function drawChannel(subscribers: number, x: number, y: number, width: number, height: number): string {
  const frame = subscribers >= 1_000_000 ? '#f2cf6b' : subscribers >= 100_000 ? '#dfe5ef' : subscribers >= 10_000 ? '#c98d57' : '#8d98b3'
  const cx = x + width / 2
  const cy = y + height / 2
  return rect(x, y, width, height, '#0d1120', 4) + `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="4" fill="none" stroke="${frame}" stroke-width="3"/><path d="M${cx - 6} ${cy - 9}l15 9-15 9z" fill="#fff"/>`
}

/**
 * Его башня — аспект «Бизнес»: нет бизнеса — нет башни. Окна горят по работе дня,
 * на крыше два медвежьих уха. Канал — экран на ней, а до неё — отдельный щит.
 */
function drawTower(scene: HeroScene): string {
  const { subscribers } = scene.life
  const hasChannel = subscribers >= 1000
  const business = Math.min(1, scene.life.aspects.business / 100)
  if (business <= 0) {
    if (!hasChannel) return ''
    return line(`M548 350V${HORIZON}M596 350V${HORIZON}`, 5, '#2a3042') + drawChannel(subscribers, 520, 292, 104, 62)
  }
  const height = 92 + 260 * business
  const width = 66 + 26 * business
  const x = 572 - width / 2
  const top = HORIZON - height
  const glass = gradient([[0, '#5d7fae'], [0.35, '#2d4468'], [1, '#141d33']], true)
  const edge = '#d8b566'
  let out = glass.def
  for (const k of [0, 1]) out += circle(x + 15 + k * (width - 30), top + 1, 12, '#22314e') + `<path d="M${x + 3 + k * (width - 30)} ${top}a12 12 0 0 1 24 0" fill="none" stroke="${edge}" stroke-width="2"/>`
  out += rect(x, top, width, height, glass.fill, 3)
  const columns = 5
  const cell = (width - 14) / columns
  for (let row = 0, y = top + 14; y < HORIZON - 12; row++, y += 11) {
    for (let col = 0; col < columns; col++) {
      const isLit = noise(row * 7.7 + col * 3.1) < 0.12 + 0.8 * scene.lights
      out += rect(x + 7 + col * cell + 1, y, cell - 3, 6.5, isLit ? '#ffdc93' : '#7f9cc4', 1).replace('/>', ` opacity="${isLit ? 0.95 : 0.22}"/>`)
    }
  }
  out += `<path d="M${x} ${top + 60}L${x + width} ${top + 8}V${top + 34}L${x} ${top + 92}Z" fill="#fff" opacity=".1"/>`
  out += `<path d="M${x} ${HORIZON}V${top + 2}H${x + width}V${HORIZON}" fill="none" stroke="${edge}" stroke-width="2"/>`
  if (hasChannel) out += drawChannel(subscribers, x + 12, top + 20, width - 24, 36)
  return out
}

/** Дом слева: сейчас — хороший жилой дом, после покупки — своя вилла. */
function drawHome(scene: HeroScene): string {
  const warm = '#ffdf9e'
  if (!scene.life.house) {
    const wall = gradient([[0, '#b9a693'], [1, '#6f6257']], true)
    let out = wall.def + rect(22, 214, 118, HORIZON - 214, wall.fill, 3) + rect(16, 208, 130, 8, '#4d443f', 2)
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 3; col++) out += rect(33 + col * 35, 230 + row * 31, 25, 19, noise(row * 5 + col * 2.3) < 0.2 + 0.7 * scene.lights ? warm : '#33405a', 1)
      out += rect(30, 250 + row * 31, 102, 2.5, '#4d443f')
    }
    return out
  }
  const wall = gradient([[0, '#f4efe6'], [1, '#c9beb0']])
  let out = wall.def
  out += rect(8, 366, 218, HORIZON - 366, wall.fill, 2) + rect(0, 358, 236, 9, '#2b2723', 1)
  out += rect(34, 296, 138, 64, wall.fill, 2) + rect(22, 288, 164, 9, '#2b2723', 1)
  out += rect(46, 306, 80, 46, warm, 1) + line('M72 306v46M99 306v46', 2, '#2b2723') + rect(136, 306, 26, 46, '#6b4a34', 1)
  out += rect(20, 378, 96, 66, warm, 1) + line('M52 378v66M84 378v66', 2, '#2b2723') + rect(132, 384, 78, 68, '#4a3b33', 1) + line('M132 401h78M132 418h78M132 435h78', 1.5, '#2b2723')
  return out
}

function drawGround(light: Light, month: number): string {
  const isWinter = month === 12 || month <= 2
  const near = isWinter ? mixColor(light[5], '#dfe8f5', 0.55) : light[5]
  const plaza = gradient([[0, mixColor(near, light[2], 0.35)], [0.35, near], [1, mixColor(near, '#05060c', 0.5)]])
  let out = plaza.def + rect(0, HORIZON, SCENE.width, BOTTOM - HORIZON, plaza.fill)
  out += line(`M0 ${HORIZON}H${SCENE.width}`, 2, light[2], 0.5)
  for (const [from, to] of [[250, 120], [300, 290], [350, 470]]) out += line(`M${from} ${HORIZON}L${to} ${BOTTOM}`, 1.5, '#ffffff', 0.1)
  return out
}

function drawSnow(month: number): string {
  if (month !== 12 && month > 2) return ''
  let out = ''
  for (let i = 0; i < 46; i++) {
    out += `<circle cx="${(noise(i + 200) * SCENE.width).toFixed(0)}" cy="${(noise(i + 300) * 580).toFixed(0)}" r="${(1 + 1.8 * noise(i + 400)).toFixed(1)}" fill="#fff" opacity="${(0.35 + 0.5 * noise(i + 500)).toFixed(2)}"/>`
  }
  return out
}

/** Насколько постамент поднял героя: первые часы видны сразу, полная высота — к 2000. */
const plinthHeight = (hours: number) => (hours > 0 ? 10 + 40 * Math.min(1, hours / 2000) ** 0.55 : 0)

/** Сияние за спиной — трудолюбие последнего месяца. */
function drawGlow(scene: HeroScene): string {
  if (scene.drive <= 0) return ''
  const height = plinthHeight(scene.workHours)
  const glow = nextClipId()
  return (
    `<radialGradient id="${glow}"><stop offset="0" stop-color="#ffd27a"/><stop offset=".45" stop-color="#ffb84d" stop-opacity=".55"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>` +
    `<ellipse cx="${HERO_X}" cy="${340 - height}" rx="${150 + 110 * scene.drive}" ry="${190 + 90 * scene.drive}" fill="url(#${glow})" opacity="${(0.25 + 0.65 * scene.drive).toFixed(2)}"/>`
  )
}

/** Постамент — трудолюбие за всё время: каждая готовая плита отделена золотой линией. */
function drawPlinth(scene: HeroScene): string {
  const height = plinthHeight(scene.workHours)
  if (height <= 0) return ''
  let out = ''
  const slab = 10
  const stone = gradient([[0, '#4a5163'], [1, '#262b38']])
  out += stone.def + `<ellipse cx="${HERO_X}" cy="${HERO_GROUND + 9}" rx="168" ry="13" fill="#0b0d16" opacity=".45"/>`
  for (let from = 0; from < height; from += slab) {
    const size = Math.min(slab, height - from)
    const half = 152 - (from / slab) * 5
    const top = HERO_GROUND + 8 - from - size
    out += rect(HERO_X - half, top, half * 2, size + 0.5, stone.fill, 2)
    if (size === slab) out += line(`M${HERO_X - half + 2} ${top + 1}H${HERO_X + half - 2}`, 1.8, '#d8b566')
    else out += line(`M${HERO_X - half + 2} ${top + 0.8}H${HERO_X + half - 2}`, 1.6, '#b4bbc9')
  }
  // Верхняя грань — на ней он и стоит.
  const edge = HERO_GROUND + 8 - height
  const half = 152 - Math.floor((height - 0.01) / slab) * 5
  out += `<path d="M${HERO_X - half} ${edge}L${HERO_X - half + 16} ${edge - 17}H${HERO_X + half - 16}L${HERO_X + half} ${edge}Z" fill="#687084"/>` + line(`M${HERO_X - half} ${edge}H${HERO_X + half}`, 2, '#d8b566')
  return out
}

/** Всё за спиной героя: город, дом, башня, машины и семья. */
export function drawScene(scene: HeroScene): string {
  const light = lightAt(scene.life.overall)
  const wife = wifeLook(scene)
  const child = childLook(scene)
  let out = drawSky(light, scene.life.overall) + drawSkyline(light) + drawHome(scene) + drawTower(scene) + drawGlow(scene) + drawGround(light, scene.month)
  if (scene.life.wifeCar > 0) out += drawCar(WIFE_CARS[scene.life.wifeCar - 1], -40, CAR_GROUND - 14)
  out += drawCar(MY_CARS[scene.life.car], 422, CAR_GROUND)
  out += drawSnow(scene.month) + drawPlinth(scene)
  // Чем теплее в семье, тем ближе стоят.
  out += `<g transform="translate(${wife.x} 226) scale(.68)">${drawBear(wife.body, wife.outfit)}</g>`
  out += `<g transform="translate(${child.x} 377) scale(.42)">${drawBear(child.body, child.outfit)}</g>`
  return out
}

/** Студия: тёмный фон и свет сверху — смотреть только на фигуру. */
export function drawStudio(): string {
  const wall = gradient([[0, '#23283a'], [0.7, '#141824'], [1, '#0c0f18']])
  const spot = nextClipId()
  return (
    wall.def +
    rect(0, 0, SCENE.width, BOTTOM, wall.fill) +
    `<radialGradient id="${spot}"><stop offset="0" stop-color="#8fa3d0" stop-opacity=".5"/><stop offset="1" stop-color="#8fa3d0" stop-opacity="0"/></radialGradient>` +
    `<ellipse cx="345" cy="320" rx="300" ry="270" fill="url(#${spot})"/><ellipse cx="345" cy="566" rx="240" ry="26" fill="#8fa3d0" opacity=".14"/>`
  )
}

/** Место героя: в городе он слева от машины на постаменте, в студии — по центру и крупнее. */
export function heroPlace(scene: HeroScene | null): string {
  return scene ? `translate(142 ${(92 - plinthHeight(scene.workHours)).toFixed(1)}) scale(1.05)` : 'translate(107 31) scale(1.19)'
}
