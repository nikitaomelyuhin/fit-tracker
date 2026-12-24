import type { HeroScene } from '../model/types'
import { circle, INK, line, nextClipId, rect, shape, smooth } from './svg'

/** Границы рисунка: слева и справа от медведя — место для вещей. */
export const ROOM = { x: -60, y: -30, width: 520, height: 510 }
const RIGHT = ROOM.x + ROOM.width
const FLOOR = 396

/** Отделка комнаты по ступеням дела: стена, узор, пол, плинтус. */
const FINISH = [
  { wall: '#8d8f9c', pattern: '#85879a', floor: '#6b5a55', trim: '#5a4b48' },
  { wall: '#9fb0b8', pattern: '#96a8b1', floor: '#85695a', trim: '#6d5448' },
  { wall: '#a9c9c0', pattern: '#9fc1b7', floor: '#96735c', trim: '#f0ece2' },
  { wall: '#b9d6c4', pattern: '#aecdb9', floor: '#a67c5c', trim: '#f5f1e6' },
  { wall: '#c3c9ea', pattern: '#b7bee3', floor: '#a9805f', trim: '#f7f4ee' },
  { wall: '#cbbdee', pattern: '#c0b0e7', floor: '#8f6b58', trim: '#faf6f0' },
  { wall: '#f0cfa8', pattern: '#e9c497', floor: '#7f5a4a', trim: '#fff7ea' },
  { wall: '#7f9fc4', pattern: '#7595bb', floor: '#6a4a40', trim: '#f2c86a' },
  { wall: '#5e6fa3', pattern: '#566799', floor: '#54393a', trim: '#f2c14e' },
  { wall: '#4d4377', pattern: '#574c86', floor: '#3f2b38', trim: '#ffd35c' },
]

/** Свечение экрана в этот день: выключен, ниже минимума … топ. */
const SCREEN = ['#2b3044', '#c96a6a', '#e9a24a', '#ecdf62', '#5fdc9a', '#c07bf2']
const BOOKS = ['#d9604c', '#f0b24d', '#4a78b0', '#5fa06b', '#9a6cc9', '#3f9aa5']

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))

function drawWalls(scene: HeroScene): string {
  const finish = FINISH[scene.stage]
  let out = rect(ROOM.x, ROOM.y, ROOM.width, ROOM.height, finish.wall)
  for (let x = ROOM.x + 14; x < RIGHT; x += 40) {
    if (scene.stage >= 5) {
      for (let y = ROOM.y + 20 + ((x / 2) % 2 ? 0 : 20); y < FLOOR; y += 40) out += `<path d="M${x} ${y - 7}l7 7-7 7-7-7z" fill="${finish.pattern}"/>`
    } else if (scene.stage >= 2) out += rect(x, ROOM.y, 16, FLOOR - ROOM.y, finish.pattern)
  }
  // Пока ремонт не доделан — пятно без краски и трещина у потолка.
  if (!scene.life.renovated && scene.stage < 3) {
    out += `<path d="M70 -30q12 26 40 22q24 -2 30 -22z" fill="${finish.pattern}"/>` + line('M288 -30l-9 17 10 9-6 14', 2.5, finish.trim, 0.6)
  }
  out += rect(ROOM.x, FLOOR, ROOM.width, 90, finish.floor) + rect(ROOM.x, FLOOR - 5, ROOM.width, 8, finish.trim)
  for (const [x, y] of [[-20, 424], [90, 460], [330, 432], [250, 470], [-40, 466]]) out += line(`M${x} ${y}h54`, 2.5, finish.trim, 0.16)
  // Ковёр появляется с третьей ступени и растёт.
  if (scene.stage >= 2) {
    const rx = 120 + 9 * scene.stage
    out += `<ellipse cx="200" cy="448" rx="${rx}" ry="26" fill="${scene.stage >= 7 ? '#a8323c' : '#5f79b5'}"/><ellipse cx="200" cy="448" rx="${rx - 14}" ry="19" fill="none" stroke="${finish.trim}" stroke-width="3" opacity=".7"/>`
  }
  return out
}

/** Вид за окном: сезон — по месяцу, высота и город — по ступени дела, дом — по «Жизни». */
function drawWindow(scene: HeroScene): string {
  const { stage, month } = scene
  const width = 88 + 4 * stage
  const height = 104 + 9 * stage
  const x = -48
  const y = 6
  const ground = y + height
  const winter = month === 12 || month <= 2
  const autumn = month >= 9 && month <= 11
  const sky = winter ? '#a9bfe0' : autumn ? '#f2c79a' : month <= 5 ? '#a8dcf2' : '#8fd0f7'
  const id = nextClipId()

  let view = rect(x, y, width, height, sky) + circle(x + width - 20, y + 22, 10, winter ? '#f3f0e0' : '#ffe48a')
  const rise = 14 + 6 * stage
  const buildings = winter ? '#7e90b8' : autumn ? '#c58d74' : '#7fa8c9'
  for (let i = 0; i < 6; i++) {
    const h = 22 + ((i * 37) % 29) + (stage >= 3 ? rise * (0.4 + ((i * 53) % 7) / 10) : 0)
    const bx = x + i * 23 - 4
    view += rect(bx, ground - h, 20, h, buildings)
    for (let wy = ground - h + 6; wy < ground - 6; wy += 10) for (const wx of [4, 12]) if ((i + wy + wx) % 3) view += rect(bx + wx, wy, 4, 5, '#ffe9a8')
  }
  if (scene.life.house) {
    view += shape(`M${x + 14} ${ground - 26}l22 -20 22 20v26h-44z`, '#f3e2c4', 3) + shape(`M${x + 8} ${ground - 24}l28 -25 28 25z`, '#c4523f', 3) + rect(x + 31, ground - 16, 10, 16, '#7a4a30')
  }
  if (stage < 6) {
    const crown = winter ? '#f4f8ff' : autumn ? '#e07b34' : month <= 5 ? '#93cf7a' : '#4f9e58'
    const treeX = x + width - 22
    view += rect(treeX - 3, ground - 30, 6, 30, '#7a4a30') + circle(treeX, ground - 40, 17, crown) + circle(treeX - 11, ground - 30, 11, crown)
    if (autumn) for (const [lx, ly] of [[-26, -52], [-34, -20], [4, -14]]) view += rect(treeX + lx, ground + ly, 5, 4, '#e8a23c', 2)
  }
  const cars = ['#8a94a6', '#3f7fc4', '#2f3448', '#16161f']
  if (stage < 5) {
    const car = cars[scene.life.car]
    view += rect(x + 6, ground - 11, 32, 8, car, 3) + rect(x + 13, ground - 17, 17, 8, car, 3) + circle(x + 13, ground - 3, 3.5, INK) + circle(x + 31, ground - 3, 3.5, INK)
  }
  if (winter) {
    view += rect(x, ground - 4, width, 4, '#f4f8ff')
    for (let i = 0; i < 14; i++) view += circle(x + ((i * 41) % width), y + 8 + ((i * 29) % (height - 14)), 2, '#ffffff')
  }
  // Мало энергии — за окном темнеет.
  view += rect(x, y, width, height, '#1d2140').replace('/>', ` opacity="${clamp((0.75 - scene.energy) * 0.9, 0, 0.6).toFixed(2)}"/>`)

  const frame = stage >= 7 ? '#d9b04a' : '#f5f1e6'
  let out = `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6"/></clipPath><g clip-path="url(#${id})">${view}</g>`
  out += `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" fill="none" stroke="${INK}" stroke-width="12"/><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" fill="none" stroke="${frame}" stroke-width="7"/>`
  if (stage < 5) out += line(`M${x + width / 2} ${y}V${ground}`, 5, frame)
  out += rect(x - 8, ground, width + 16, 8, frame, 3, 3)
  return out
}

/** Стол слева: сначала ноутбук на ящике, потом мониторы, свет и камера — от часов дела. */
function drawDesk(scene: HeroScene): string {
  const { workHours: hours, stage, screen } = scene
  if (hours <= 0) return ''
  const top = 296
  const wood = stage >= 7 ? '#5a3a30' : '#a8714a'
  const glow = SCREEN[screen]
  let out = ''
  if (hours < 10) {
    // Самое начало: ящик вместо стола.
    out += rect(-46, top + 34, 84, 72, '#b98a58', 3, 5) + line(`M-46 ${top + 58}h84M-46 ${top + 82}h84`, 4)
    out += rect(-24, top + 4, 44, 28, glow, 4, 4) + rect(-30, top + 29, 56, 7, '#aab3c4', 3, 3)
    return out
  }
  const width = 128 + Math.min(18, hours / 40)
  out += line(`M-44 ${top + 12}V${FLOOR + 22}M${width - 72} ${top + 12}V${FLOOR + 22}`, 12) + line(`M-44 ${top + 12}V${FLOOR + 22}M${width - 72} ${top + 12}V${FLOOR + 22}`, 6, wood)
  if (hours >= 40) for (const y of [16, 40]) out += rect(-54, top + y, 40, 22, wood, 3, 4) + circle(-34, top + y + 11, 3, '#f2c14e')
  // Экран: ноутбук → монитор → два → широкий.
  if (hours < 25) out += rect(-28, top - 36, 54, 34, glow, 4, 4)
  else if (hours < 300) out += rect(-14, top - 14, 10, 14, '#59637d', 0, 3) + rect(-44, top - 62, 72, 48, glow, 5, 5)
  else if (hours < 900) out += rect(-32, top - 14, 8, 14, '#59637d', 0, 3) + rect(24, top - 14, 8, 14, '#59637d', 0, 3) + rect(-56, top - 60, 58, 46, glow, 5, 5) + rect(4, top - 60, 50, 46, glow, 5, 5)
  else out += rect(-6, top - 14, 12, 14, '#59637d', 0, 3) + rect(-56, top - 72, 116, 58, glow, 6, 5)
  if (screen > 0) {
    const lines = Math.min(5, screen + 1)
    for (let i = 0; i < lines; i++) out += rect(hours < 25 ? -22 : hours < 300 ? -36 : -48, top - (hours < 25 ? 30 : 54) + i * (hours < 25 ? 5 : 6.5), 14 + ((i * 13) % 20), 3, '#ffffff', 1)
  }
  if (hours >= 60) {
    // Лампа.
    out += line(`M${width - 78} ${top}l-8 -30 -18 -14`, 5) + shape(`M${width - 114} ${top - 38}l18 -14 8 16z`, '#e2553f', 4)
  }
  if (hours >= 100) out += rect(width - 92, top - 12, 11, 12, '#f4f0e8', 2, 3)
  if (hours >= 150) out += rect(-50, top - 9, 26, 5, '#d9604c', 1, 2) + rect(-48, top - 4, 24, 4, '#4a78b0', 1, 2)
  out += rect(-58, top, width, 13, wood, 4, 5)
  return out
}

/** Полки справа: на верхней — медали за килограммы и кубки за жим, на нижней — книги за часы дела. */
function drawShelves(scene: HeroScene): string {
  const wood = scene.stage >= 7 ? '#5a3a30' : '#9a6544'
  let out = ''
  // Кубок за каждые 10 кг расчётного максимума сверх 100.
  const cups = clamp(Math.floor(((scene.benchMax ?? 0) - 100) / 10), 0, 9)
  for (let i = 0; i < cups; i++) {
    const x = 326 + (i % 5) * 25
    const y = i < 5 ? 98 : 72
    const gold = i >= 6 ? '#ffd35c' : i >= 3 ? '#cfd6e4' : '#d08a52'
    out += line(`M${x - 8} ${y - 19}q-7 7 5 11M${x + 8} ${y - 19}q7 7 -5 11`, 3) + shape(`M${x - 8} ${y - 22}h16q0 15 -6 16v4h5v3h-14v-3h5v-4q-6 -1 -6 -16z`, gold, 3)
  }
  out += rect(312, 100, 144, 9, wood, 3, 4)
  // Медаль за каждый ушедший килограмм; пятая и десятая — золотые.
  const medals = clamp(Math.floor(scene.weightLost), 0, 20)
  for (let i = 0; i < medals; i++) {
    const x = 321 + (i % 10) * 14
    const y = 124 + Math.floor(i / 10) * 17
    if (i < 10) out += line(`M${x} 109V${y - 4}`, 3.5, i % 2 ? '#e2553f' : '#4a78b0')
    out += circle(x, y, 6, (i + 1) % 5 === 0 ? '#ffd35c' : '#d7dde8', 2.5)
  }
  // Книга за каждые 10 часов дела; полка заполнилась — встаёт второй ряд потолще.
  const books = Math.floor(scene.workHours / 10)
  if (scene.workHours > 0) {
    out += rect(312, 208, 144, 9, wood, 3, 4)
    const shown = Math.min(books, 11)
    const tier = Math.min(3, Math.floor(Math.max(0, books - 11) / 25))
    for (let i = 0; i < shown; i++) {
      const h = 28 + ((i * 17) % 13)
      out += rect(318 + i * 12, 207 - h, 11, h, BOOKS[(i + tier * 2) % BOOKS.length], 2, 3)
      if (tier > 0) out += line(`M${320.5 + i * 12} ${207 - h + 7}h6`, 2.5, '#ffe27a')
    }
    if (books === 0) out += rect(322, 200, 34, 7, BOOKS[0], 2, 3)
  }
  return out
}

/** Рамки на стене: семья, медиа, поездки. */
function drawWallFrames(scene: HeroScene): string {
  const { life } = scene
  let out = ''
  if (life.aspects.family > 0) {
    const warm = life.aspects.family >= 80
    out += rect(318, -14, 62, 52, '#fdf3dc', 3, 5) + rect(323, -9, 52, 42, warm ? '#ffd9a0' : '#d5dbe6', 2)
    const faces: [number, number, number, string][] = [[338, 14, 10, '#c07d4c'], [359, 15, 9, '#d79a68'], [349, 24, 7, '#b06f42']]
    for (const [x, y, r, fur] of faces) {
      out += circle(x - r * 0.7, y - r * 0.8, r * 0.38, fur, 2) + circle(x + r * 0.7, y - r * 0.8, r * 0.38, fur, 2) + circle(x, y, r, fur, 2.5)
      out += circle(x - r * 0.35, y - 1, 1.1, INK) + circle(x + r * 0.35, y - 1, 1.1, INK) + line(`M${x - 2} ${y + r * 0.4}q2 2 4 0`, 1.6)
    }
    if (life.aspects.family >= 95) out += `<path d="M349 -3q-6 -8 -9 -2q-1 5 9 9q10 -4 9 -9q-3 -6 -9 2z" fill="#e2553f"/>`
  }
  if (life.subscribers >= 100) {
    const plaque = life.subscribers >= 1_000_000 ? '#ffd35c' : life.subscribers >= 100_000 ? '#dfe5ef' : life.subscribers >= 10_000 ? '#d08a52' : '#e2553f'
    const size = 40 + 5 * clamp(Math.log10(life.subscribers) - 2, 0, 4)
    out += rect(394, 6 - size / 2, size + 8, size, plaque, 8, 5) + shape(`M${394 + size * 0.42} ${6 - size * 0.2}l${size * 0.4} ${size * 0.2}-${size * 0.4} ${size * 0.2}z`, '#fff', 3)
  }
  for (let i = 0; i < Math.min(6, life.trips); i++) {
    const x = 84 + (i % 3) * 26
    const y = -22 + Math.floor(i / 3) * 18
    out += rect(x, y, 22, 15, ['#8fd0f7', '#ffd48c', '#93cf7a'][i % 3], 1, 2.5) + circle(x + 15, y + 5, 2.5, '#ffe48a')
  }
  return out
}

/** Штанга справа: блины по расчётному максимуму жима, стойка — с первой тренировки. */
function drawBarbell(scene: HeroScene): string {
  if (scene.workoutDays <= 0) return ''
  let out = ''
  const y = 300
  const left = 300
  const right = 448
  for (const x of [360, 402]) out += line(`M${x} ${y - 16}V${FLOOR + 26}M${x - 13} ${FLOOR + 26}h26`, 11) + line(`M${x} ${y - 16}V${FLOOR + 26}M${x - 13} ${FLOOR + 26}h26`, 5, '#59637d')
  out += line(`M${left - 4} ${y}H${right + 6}`, 9) + line(`M${left - 4} ${y}H${right + 6}`, 4, '#cfd6e4')
  // На сторону: максимум минус гриф 20 кг, пополам; набираем крупными блинами.
  let side = Math.max(0, ((scene.benchMax ?? 20) - 20) / 2)
  const plates: [number, number, string][] = [[25, 35, '#d9483b'], [10, 25, '#3f9e58'], [5, 19, '#f4f0e8'], [2.5, 14, '#2f3448'], [1.25, 10, '#8d98b3']]
  let offset = 0
  for (const [weight, radius, color] of plates) {
    while (side >= weight) {
      side -= weight
      out += rect(350 - offset - 9, y - radius, 9, radius * 2, color, 3, 3.5) + rect(412 + offset, y - radius, 9, radius * 2, color, 3, 3.5)
      offset += 9
    }
  }
  // Гири внизу: одна за каждые 12 тренировок (когда есть команда, это место её).
  const bells = scene.life.team > 0 ? 0 : clamp(Math.floor(scene.workoutDays / 12), 0, 6)
  for (let i = 0; i < bells; i++) {
    const x = 330 + i * 23
    const r = 10 + (i % 3) * 1.5
    const color = ['#4a78b0', '#e2553f', '#f0b24d'][i % 3]
    out += line(`M${x - 6} ${462 - r}q0 -12 6 -12q6 0 6 12`, 6) + circle(x, 464, r, color, 4)
  }
  return out
}

/** Растение слева: подрастает каждый день, который записан в дневник. */
function drawPlant(scene: HeroScene): string {
  if (scene.diaryDays <= 0) return ''
  const x = 62
  const base = 446
  const growth = clamp(1 - Math.exp(-scene.diaryDays / 170))
  const height = 14 + 150 * growth
  const leaves = Math.min(18, 2 + Math.floor(scene.diaryDays / 9))
  const droop = clamp((0.6 - scene.energy) * 1.5) * 9
  const green = scene.energy > 0.5 ? ['#4f9e58', '#6fbb6a'] : ['#7f9a4e', '#a3b062']
  let out = line(`M${x} ${base - 24}q-6 ${-height / 2} 0 ${-height}`, 7) + line(`M${x} ${base - 24}q-6 ${-height / 2} 0 ${-height}`, 3.5, green[0])
  for (let i = 0; i < leaves; i++) {
    const t = (i + 1) / leaves
    const side = i % 2 ? 1 : -1
    const ly = base - 26 - height * t
    const size = (13 + 10 * growth) * (1.1 - 0.45 * t)
    const lx = x - 3 * Math.sin(t * Math.PI)
    out += shape(smooth([[lx, ly], [lx + side * size * 0.6, ly - size * 0.6 + droop * 0.4], [lx + side * size * 1.35, ly - size * 0.25 + droop], [lx + side * size * 0.6, ly + size * 0.2 + droop * 0.5]]), green[i % 2], 3)
  }
  // Цветок — за каждые 100 дней дневника.
  const flowers = Math.min(4, Math.floor(scene.diaryDays / 100))
  for (let i = 0; i < flowers; i++) {
    const fx = x + [0, -15, 14, -4][i]
    const fy = base - 32 - height * [1, 0.72, 0.55, 0.4][i]
    for (let k = 0; k < 5; k++) out += circle(fx + 7 * Math.cos((k * 2 * Math.PI) / 5), fy + 7 * Math.sin((k * 2 * Math.PI) / 5), 5, '#f28fb1', 2)
    out += circle(fx, fy, 4, '#ffd35c', 2)
  }
  out += shape(`M${x - 19} ${base - 28}h38l-6 32h-26z`, '#c4623f', 5) + rect(x - 23, base - 34, 46, 11, '#d9754f', 3, 4.5)
  return out
}

/** Огонёк стрика работы: чем длиннее серия, тем больше. */
function drawStreak(scene: HeroScene): string {
  if (scene.workStreak < 2) return ''
  const size = 0.55 + 0.75 * clamp(Math.log(scene.workStreak) / Math.log(120))
  const outer = scene.workStreak >= 100 ? '#9a6cf2' : scene.workStreak >= 30 ? '#4aa8f2' : '#f2702c'
  return (
    `<g transform="translate(-20 ${FLOOR + 66}) scale(${size.toFixed(2)})">` +
    shape('M0 0q-26 0 -26 -26q0 -16 14 -28q0 10 7 12q-2 -20 13 -36q0 16 11 27q8 9 8 24q0 27 -27 27z', outer, 5) +
    '<path d="M1 -3q-13 0 -13 -13q0 -9 10 -20q2 9 8 13q7 5 7 10q-1 10 -12 10z" fill="#ffe27a"/></g>'
  )
}

/** Потолок: люстра и новогодняя гирлянда. */
function drawCeiling(scene: HeroScene): string {
  let out = ''
  if (scene.isHoliday) {
    out += line(`M${ROOM.x} -18Q70 22 200 -14T${RIGHT} -18`, 3, '#2f5b3c')
    const colors = ['#ffd35c', '#e2553f', '#5fdc9a', '#6ab7f5']
    for (let i = 0; i <= 20; i++) {
      const t = i / 20
      const x = ROOM.x + ROOM.width * t
      out += circle(x, -14 + 17 * Math.sin(t * Math.PI * 2) * (t < 0.5 ? 1 : 0.6), 5.5, colors[i % 4], 2)
    }
  } else {
    const y = -8
    out += line(`M200 -30V${y}`, 4)
    if (scene.stage >= 6) {
      for (const k of [-1, 0, 1]) out += line(`M200 ${y}q${k * 18} 10 ${k * 32} 2`, 4, '#d9b04a') + circle(200 + k * 32, y + 2 + (k ? 0 : 8), 6, '#fff1b8', 2.5)
    } else out += shape(`M${182 - scene.stage} ${y + 14}q18 -20 ${36 + 2 * scene.stage} 0z`, scene.stage >= 3 ? '#f0b24d' : '#c9ccd6', 4)
  }
  return out
}

/** Микрофон и камера — от «Личности» и «Медиа» или от ступени дела. */
function drawStudio(scene: HeroScene): string {
  const { life, stage } = scene
  const media = Math.max(life.aspects.media, stage >= 3 ? 10 + stage * 5 : 0)
  let out = ''
  if (life.aspects.personality > 0) {
    const reach = 10 + 0.24 * life.aspects.personality
    out += line(`M44 296l${reach * 0.3} ${-reach - 14}`, 5) + rect(38 + reach * 0.3, 258 - reach, 14, 26, '#3b4358', 7, 4)
  }
  if (media > 0) {
    const x = 326
    out += line(`M${x} 268L${x - 16} ${FLOOR + 30}M${x} 268L${x + 16} ${FLOOR + 30}M${x} 268V${FLOOR + 20}`, 6) + rect(x - 20, 238, 38, 28, media >= 40 ? '#2f3448' : '#6b7690', 5, 4.5) + circle(x - 20, 252, 9, '#9fd0f2', 4)
    if (media >= 25) out += circle(x + 10, 233, 5, '#e2553f', 3)
  }
  return out
}

/** Команда: коллеги выглядывают снизу справа. */
function drawTeam(scene: HeroScene): string {
  const count = scene.life.team <= 0 ? 0 : Math.min(5, 1 + Math.floor(Math.log2(scene.life.team + 1)))
  const furs = ['#8d8f9c', '#d79a68', '#6d4a3a', '#e8dccb', '#b06f42']
  let out = ''
  for (let i = 0; i < count; i++) {
    const x = 434 - i * 27
    const y = 474 - (i % 2) * 6
    out += circle(x - 9, y - 13, 5.5, furs[i], 3) + circle(x + 9, y - 13, 5.5, furs[i], 3) + circle(x, y, 15, furs[i], 4) + circle(x - 5, y - 2, 1.8, INK) + circle(x + 5, y - 2, 1.8, INK) + circle(x, y + 4, 2.4, INK)
  }
  return out
}

/** Комната без медведя. */
export function drawRoom(scene: HeroScene): string {
  return (
    drawWalls(scene) +
    drawWindow(scene) +
    drawCeiling(scene) +
    drawWallFrames(scene) +
    drawShelves(scene) +
    drawStudio(scene) +
    drawDesk(scene) +
    drawBarbell(scene) +
    drawPlant(scene) +
    drawStreak(scene) +
    drawTeam(scene)
  )
}
