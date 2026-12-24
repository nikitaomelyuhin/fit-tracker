import type { HeroBody, HeroOutfit, HeroWear } from '../model/types'
import { circle, ellipse, INK, line, nextClipId, part, rect, shape, smooth, spark, tube, type Point, type TubePoint } from './svg'

/** Краски рисунка (не интерфейса) — поэтому здесь, а не в токенах. */
const FUR = ['#c07d4c', '#9c5d37'] as const
const BELLY = '#f3d3a4'
const BELLY_SHADE = '#dcb27e'
const PINK = '#e58a78'
const NOSE = '#3a2424'

const CX = 200
const GROUND = 448

const LONG_SLEEVE: HeroWear[] = ['longsleeve', 'hoodie', 'sweater', 'shirt', 'shirtTie', 'blazer', 'suit', 'tuxedo']
const FORMAL: HeroWear[] = ['shirt', 'shirtTie', 'blazer', 'suit', 'tuxedo']
const JACKET: HeroWear[] = ['blazer', 'suit', 'tuxedo']
/** Верх закрывает живот и пресс. */
const isCovered = (wear: HeroWear) => wear !== 'shorts' && wear !== 'tank'

type Side = -1 | 1
type ArmKind = 'hang' | 'hips' | 'thumb' | 'flex' | 'cheer' | 'carry' | 'laptop'

interface Frame {
  slump: number
  shoulder: number
  chest: number
  belly: number
  hip: number
}

function frameOf(body: HeroBody): Frame {
  const { fat } = body
  return {
    slump: (1 - body.energy) * 12,
    shoulder: 58 + 38 * body.shoulders + 8 * fat,
    chest: 60 + 14 * body.chest + 18 * body.back + 20 * fat,
    belly: 57 + 62 * fat * fat + 8 * fat + 2 * body.abs,
    hip: 52 + 30 * fat + 5 * body.legs,
  }
}

function drawLegs(body: HeroBody, outfit: HeroOutfit): string {
  const width = 25 + 9 * body.fat + 11 * body.legs
  const offset = 30 + 13 * body.fat + 6 * body.legs
  const long = isCovered(outfit.wear) && outfit.wear !== 'tee'
  const foot = FORMAL.includes(outfit.wear)
    ? (['#7a4a30', '#5a3422'] as const)
    : long
      ? (['#f4f0e8', '#d3ccbf'] as const)
      : FUR
  let out = ''
  for (const k of [-1, 1] as Side[]) {
    if (!long) {
      out += part(tube([[CX + k * (offset + 4), 396, width - 8], [CX + k * (offset + 6), 424, width - 8]]), FUR)
    }
    out += part(
      tube([[CX + k * offset, 356, width], [CX + k * (offset + 4), 392, width - 1], [CX + k * (offset + 6), long ? 420 : 404, width - 4]]),
      outfit.bottom,
    )
    out += part(
      smooth([
        [CX + k * (offset - width + 4), GROUND - 2],
        [CX + k * (offset - width + 8), GROUND - 24],
        [CX + k * (offset + 8), GROUND - 33],
        [CX + k * (offset + width + 10), GROUND - 22],
        [CX + k * (offset + width + 17), GROUND - 2],
        [CX + k * (offset + 8), GROUND + 3],
      ]),
      foot,
      { shift: 5 },
    )
    if (!long) for (const toe of [-9, 3, 15]) out += line(`M${CX + k * (offset + toe + 5)} ${GROUND - 4}v-8`)
  }
  return out
}

/** Что делает каждая рука: левая на экране (−1) и правая (1). */
function armKind(outfit: HeroOutfit, side: Side): ArmKind {
  if (outfit.pose === 'thumb') return side < 0 ? 'hips' : 'thumb'
  if (outfit.pose === 'carry') return side < 0 ? 'hips' : 'carry'
  return outfit.pose
}

function armAxis(kind: ArmKind, body: HeroBody, frame: Frame): TubePoint[] {
  const { fat, energy } = body
  const y = 236 + frame.slump
  const x = frame.shoulder - 8
  const deltoid = 19 + 14 * body.shoulders + 6 * fat
  const upper = 18 + 15 * body.arms + 6 * fat
  const lower = 16 + 10 * body.arms + 5 * fat
  const hand = 21 + 4 * body.arms
  const waist = Math.max(frame.belly, frame.hip)
  switch (kind) {
    case 'flex':
      return [[x, y + 4, deltoid], [x + 34 + 10 * body.arms, y + 6, upper * 1.12], [x + 56 + 16 * body.arms, y - 8, lower + 2], [x + 52 + 13 * body.arms, y - 40, lower], [x + 42 + 10 * body.arms, y - 62, hand]]
    case 'cheer':
      return [[x, y + 4, deltoid], [x + 30, y - 14, upper], [x + 48, y - 44, lower + 1], [x + 56, y - 76, lower], [x + 58, y - 102, hand]]
    case 'hips':
      return [[x, y + 4, deltoid], [x + 27 + 8 * fat, y + 36, upper], [x + 38 + 18 * fat, y + 62, lower + 1], [waist + 12, y + 88, lower], [waist - 6, y + 100, hand - 3]]
    case 'thumb':
    case 'carry':
      return [[x, y + 4, deltoid], [x + 22, y + 36, upper], [x + 34 + 6 * fat, y + 54, lower + 1], [x + 50, y + 34, lower], [x + 58, y + 10, hand]]
    case 'laptop':
      return [[x, y + 4, deltoid], [x + 18 + 10 * fat, y + 42, upper], [x + 14 + 12 * fat, y + 70, lower + 1], [x - 18 + 8 * fat, y + 80, lower], [34, y + 76, hand - 2]]
    case 'hang': {
      const out = Math.max(0, frame.belly - frame.shoulder) * 0.9
      const droop = 1 - energy
      return [[x - 2, y + 4, deltoid], [x + 10 + out * 0.6, y + 44, upper], [x + 14 + out, y + 78, lower + 1], [x + 10 + out - droop * 8, y + 104, lower], [x + 6 + out - droop * 12, y + 122, hand]]
    }
  }
}

function placed(axis: TubePoint[], side: Side): TubePoint[] {
  return axis.map(([x, y, r]) => [CX + side * x, y, r])
}

function drawProp(outfit: HeroOutfit, x: number, y: number): string {
  switch (outfit.prop) {
    case 'dumbbell':
      return (
        rect(x - 38, y - 6, 76, 12, '#aab3c4', 3, 4) +
        [-1, 1].map((k) => rect(x + k * 33 - 8, y - 24, 16, 48, '#3b4358', 5, 5) + rect(x + k * 45 - 5, y - 16, 10, 32, '#59637d', 4, 4)).join('')
      )
    case 'donut':
      return (
        circle(x + 2, y - 26, 25, '#e0a35d', 5) +
        `<path d="${ellipse(x + 2, y - 28, 21, 19)}" fill="#f28fb1"/>` +
        circle(x + 2, y - 26, 7, '#7a4a30', 4) +
        [[-12, -36, '#fff'], [8, -42, '#ffe27a'], [16, -26, '#7fd4c1'], [-8, -18, '#ffe27a']].map((s) => rect(x + Number(s[0]), y + Number(s[1]), 7, 3.5, String(s[2]), 2)).join('')
      )
    case 'mug':
      return (
        `<path d="M${x + 16} ${y - 34}q18 -2 16 13q-2 13 -17 11" fill="none" stroke="${INK}" stroke-width="9"/>` +
        rect(x - 18, y - 46, 36, 42, '#f4f0e8', 6, 5) +
        rect(x - 12, y - 30, 24, 8, '#e2553f', 2) +
        line(`M${x - 6} ${y - 56}q-5 -7 0 -13M${x + 7} ${y - 56}q-5 -7 0 -13`, 3.5, '#ffffff', 0.7)
      )
    case 'mic':
      return rect(x - 6, y - 40, 12, 46, '#59637d', 4, 4) + circle(x, y - 50, 16, '#3b4358', 5) + line(`M${x - 10} ${y - 54}h20M${x - 10} ${y - 46}h20`, 2.5, '#8d98b3')
    case 'none':
      return ''
  }
}

function drawArm(side: Side, body: HeroBody, outfit: HeroOutfit, frame: Frame): string {
  const kind = armKind(outfit, side)
  const axis = placed(armAxis(kind, body, frame), side)
  const hand = axis[4]
  const upper = axis[1][2]
  let out = ''
  if (LONG_SLEEVE.includes(outfit.wear)) {
    out += part(tube(axis.slice(0, 4).map(([x, y, r]) => [x, y, r + 2])), outfit.top)
  } else {
    const strength = Math.min(1, (body.arms - 0.25) * 1.7)
    const biceps =
      strength > 0
        ? line(
            `M${axis[1][0] - side * upper * 0.7} ${axis[1][1] + (kind === 'flex' ? -upper * 0.35 : -4)}q${side * upper * 0.8} ${kind === 'flex' ? -8 : 10} ${side * upper * 1.25} ${kind === 'flex' ? 6 : 2}`,
            4,
            FUR[1],
            strength,
          )
        : ''
    out += part(tube(axis.slice(0, 4)), FUR, { inner: biceps })
    if (outfit.wear === 'tee') {
      const [x, y, r] = axis[0]
      out += part(tube([[x, y, r + 2], [x + (axis[1][0] - x) * 0.35, y + (axis[1][1] - y) * 0.35, r + 3], [x + (axis[1][0] - x) * 0.7, y + (axis[1][1] - y) * 0.7, upper + 4]]), outfit.top)
    }
  }
  if (outfit.accessories.includes('watch') && side < 0) out += circle(axis[3][0], axis[3][1], axis[3][2] * 0.55, '#f7c948', 5)
  const held = side > 0 && (kind === 'carry' || kind === 'flex') ? drawProp(outfit, hand[0], hand[1]) : ''
  if (kind === 'carry') out += held
  out += part(ellipse(hand[0], hand[1], hand[2], hand[2] * 0.95), FUR, { shift: 6 })
  const [hx, hy, hr] = hand
  if (kind === 'thumb') {
    out += part(tube([[hx - side * 4, hy - 14, 9], [hx - side * 6, hy - 32, 8]]), FUR, { shift: 3 })
    out += line(`M${hx + side * 4} ${hy - 3}h${side * 14}M${hx + side * 4} ${hy + 7}h${side * 12}`, 3.5)
  } else if (kind === 'flex' || kind === 'cheer' || kind === 'carry') {
    out += line(`M${hx - side * 10} ${hy - 6}h${side * 13}M${hx - side * 10} ${hy + 3}h${side * 13}`, 3.5)
  } else if (kind === 'hang') {
    out += line(`M${hx - 6} ${hy + hr - 3}v-8M${hx + 5} ${hy + hr - 3}v-8`, 3.5)
  }
  return out
}

/** Кисть поверх корпуса — для рук на поясе. */
function drawHandOnHip(side: Side, body: HeroBody, outfit: HeroOutfit, frame: Frame): string {
  if (armKind(outfit, side) !== 'hips') return ''
  const [x, y, r] = placed(armAxis('hips', body, frame), side)[4]
  return part(ellipse(x + side * 2, y, r, r - 2), FUR, { shift: 5 })
}

function drawPelvis(outfit: HeroOutfit, body: HeroBody, frame: Frame): string {
  const h = frame.hip + 5
  const strings = isCovered(outfit.wear) && outfit.wear !== 'tee' ? '' : line(`M${CX - 6} 366l-4 15M${CX + 6} 366l4 15`, 4.5, '#fff')
  const belt = outfit.accessories.includes('belt') ? `<path d="M${CX - h - 6} 352Q${CX} 362 ${CX + h + 6} 352V368Q${CX} 378 ${CX - h - 6} 368Z" fill="#7a4a30"/>` + rect(CX - 11, 357, 22, 15, '#f7c948', 3, 3) : strings
  return part(
    smooth([
      [CX - h + 3, 354],
      [CX, 360 + 5 * body.fat],
      [CX + h - 3, 354],
      [CX + h + 4, 378],
      [CX + h * 0.62, 402],
      [CX, 392],
      [CX - h * 0.62, 402],
      [CX - h - 4, 378],
    ]),
    outfit.bottom,
    { shift: 6, inner: belt },
  )
}

function bellyFur(body: HeroBody, frame: Frame, top: number): string {
  const { fat, chest, abs } = body
  const w = frame.belly * 0.72
  const y = 316 - 4 * fat
  let out = `<path d="${smooth([[CX, top + 34], [CX + w * 0.82, top + 58], [CX + w, y], [CX + w * 0.7, 376], [CX, 392], [CX - w * 0.7, 376], [CX - w, y], [CX - w * 0.82, top + 58]])}" fill="${BELLY}"/>`
  const pecs = Math.min(1, (chest - 0.15) * 1.6)
  if (pecs > 0) {
    const p = frame.chest * 0.62
    out += line(`M${CX - p} ${top + 52}q${p * 0.45} ${13 + 8 * chest} ${p} 3q${p * 0.55} ${10 + 8 * chest} ${p} -3`, 4.5, BELLY_SHADE, pecs)
    out += line(`M${CX} ${top + 36}v24`, 4, BELLY_SHADE, pecs)
  }
  // Кубики проступают двумя путями: меньше жира и сильнее пресс.
  const cubes = Math.max(0, 1 - fat * 2) * (0.35 + 0.65 * abs)
  if (cubes > 0.05) {
    out += line(`M${CX} ${top + 72}V372`, 4.5, BELLY_SHADE, cubes)
    for (const row of [92, 116, 140]) {
      out += line(`M${CX - 30} ${top + row - 3}q14 8 26 2M${CX + 30} ${top + row - 3}q-14 8 -26 2`, 4.5, BELLY_SHADE, cubes)
    }
  }
  out += line(`M${CX - 4} ${346 + 6 * fat}q4 5 8 0`, 4.5, BELLY_SHADE, Math.max(0, 1 - cubes * 2))
  if (fat > 0.4) out += line(`M${CX - w * 0.62} 371q${w * 0.62} ${14 * fat} ${w * 1.24} 0`, 4.5, BELLY_SHADE, Math.min(1, (fat - 0.4) * 2))
  // Бока.
  if (fat > 0.65) out += line(`M${CX - frame.belly + 6} 338q14 9 24 2M${CX + frame.belly - 6} 338q-14 9 -24 2`, 4.5, FUR[1], (fat - 0.65) * 2.5)
  return out
}

function clothDetails(body: HeroBody, outfit: HeroOutfit, frame: Frame, top: number): string {
  const { wear } = outfit
  const [, shade] = outfit.top
  let out = ''
  if (!JACKET.includes(wear)) {
    const pecs = Math.min(1, (body.chest - 0.2) * 1.4)
    if (pecs > 0) {
      const p = frame.chest * 0.6
      out += line(`M${CX - p} ${top + 52}q${p / 2} 16 ${p} 3q${p / 2} 13 ${p} -3`, 5, shade, pecs)
    }
    if (body.fat > 0.4) {
      const w = frame.belly * 0.7
      out += line(`M${CX - w} 356q${w} ${20 * body.fat} ${w * 2} 0`, 5, shade, Math.min(1, (body.fat - 0.4) * 3))
    }
  }
  if (wear === 'hoodie') {
    out += `<path d="M${CX - 46} 330h92l12 40h-116z" fill="${shade}"/>` + line(`M${CX - 14} ${top + 20}v30M${CX + 14} ${top + 20}v30`, 5, '#ffffff', 0.9)
  }
  if (wear === 'sweater') {
    for (const y of [70, 92]) {
      let zigzag = `M${CX - 130} ${top + y}`
      for (let i = 0; i < 18; i++) zigzag += `l7 ${i % 2 ? 9 : -9}`
      out += line(zigzag, 5, y === 70 ? '#ffffff' : shade, 0.85)
    }
  }
  if (wear === 'shirt' || wear === 'shirtTie') {
    out += line(`M${CX} ${top + 20}V384`, 4, shade)
    for (const y of [62, 92, 122, 152]) out += circle(CX + 8, top + y, 3, INK)
    out += `<path d="M${CX - 34} ${top - 8}L${CX} ${top + 34}L${CX - 32} ${top + 40}L${CX - 52} ${top + 4}ZM${CX + 34} ${top - 8}L${CX} ${top + 34}L${CX + 32} ${top + 40}L${CX + 52} ${top + 4}Z" fill="${outfit.top[0]}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`
  }
  const tie = `<path d="M${CX - 10} ${top + 14}h20l-6 14 10 46-14 18-14-18 10-46z" fill="#e2553f" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`
  if (wear === 'shirtTie') out += tie
  if (JACKET.includes(wear)) {
    const inner = wear === 'blazer' ? '#c9d2e4' : '#fbf7ee'
    out += `<path d="M${CX - 34} ${top - 8}h68L${CX} 322z" fill="${inner}"/>`
    if (wear === 'suit') out += tie
    if (wear === 'tuxedo') out += `<path d="M${CX} ${top + 26}l-20 -11v22zl20 -11v22z" fill="#1b1b24" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`
    const lapel = wear === 'tuxedo' ? '#0f0f16' : shade
    out += `<path d="M${CX - 36} ${top - 6}l-22 26 16 14-12 10L${CX} 324M${CX + 36} ${top - 6}l22 26-16 14 12 10L${CX} 324" fill="${lapel}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`
    out += line(`M${CX} 324V384`, 4.5) + circle(CX + 9, 342, 4.5, '#f2c14e')
    if (wear !== 'blazer') out += `<path d="M${CX + frame.chest * 0.55} ${top + 58}h22l-4-12-7 6-5-9z" fill="#fbf7ee"/>`
  }
  return out
}

function drawTorso(body: HeroBody, outfit: HeroOutfit, frame: Frame): string {
  const top = 205 + frame.slump
  const half: Point[] = [
    [34 + 8 * body.shoulders, top],
    [frame.shoulder - 4, top + 16],
    [frame.chest + 6 * body.back, top + 46],
    [(frame.chest + frame.belly) / 2 - 10 * body.back * (1 - Math.min(1, body.fat)), top + 82],
    [frame.belly, 322],
    [frame.hip + 6, 360],
    [frame.hip - 14, 380],
  ]
  const outline: Point[] = [[0, top - 6], ...half, [0, 386], ...half.slice().reverse().map(([x, y]): Point => [-x, y])]
  const path = smooth(outline.map(([x, y]): Point => [CX + x, y]))

  if (isCovered(outfit.wear)) return part(path, outfit.top, { shift: 11, inner: clothDetails(body, outfit, frame, top) })

  let out = part(path, FUR, { shift: 11, inner: bellyFur(body, frame, top) })
  if (outfit.wear === 'tank') {
    const id = nextClipId()
    const n = 40 + 6 * body.shoulders
    const left = CX - frame.chest - 30
    const right = CX + frame.chest + 30
    const tank = `M${CX - n} ${top - 12}Q${CX - n + 2} ${top + 44} ${left} ${top + 58}V400H${right}V${top + 58}Q${CX + n - 2} ${top + 44} ${CX + n} ${top - 12}L${CX + n - 18} ${top - 12}Q${CX} ${top + 62} ${CX - n + 18} ${top - 12}Z`
    out +=
      `<clipPath id="${id}"><path d="${path}"/></clipPath><g clip-path="url(#${id})"><path d="${tank}" fill="${outfit.top[0]}" stroke="${INK}" stroke-width="5"/>${clothDetails(body, outfit, frame, top)}</g>` +
      `<path d="${path}" fill="none" stroke="${INK}" stroke-width="6"/>`
  }
  return out
}

function drawLaptop(slump: number, handRadius: number): string {
  const y = 278 + slump
  let out = shape(`M${CX - 52} ${y}h104l6 62h-116z`, '#cfd6e4', 6) + circle(CX, y + 32, 8, '#8f9ab3')
  for (const k of [-1, 1]) out += part(ellipse(CX + k * 58, y + 52, handRadius - 3, handRadius - 5), FUR, { shift: 5 })
  return out
}

function drawFace(body: HeroBody, outfit: HeroOutfit, width: number): string {
  const { energy: e, fat } = body
  let out = `<path d="${smooth([[0, 4], [27, 8], [43, 28], [34, 50], [0, 60], [-34, 50], [-43, 28], [-27, 8]])}" fill="${BELLY}"/>`
  const open = Math.min(1, 0.38 + e * 0.75)
  const drop = (1 - e) * 4
  for (const k of [-1, 1]) {
    const x = k * 36
    if (outfit.happy) out += line(`M${x - 12} -1q12 -17 24 0`, 7)
    else {
      out +=
        `<ellipse cx="${x}" cy="${-4 + drop}" rx="11.5" ry="${15 * open}" fill="${INK}"/><circle cx="${x - 3.5}" cy="${-9 * open + drop}" r="${4.5 * open}" fill="#fff"/>` +
        `<circle cx="${x + 4}" cy="${3 * open + drop - 1}" r="2.2" fill="#fff" opacity=".8"/>`
      // Усталость приходит постепенно: сначала веки, потом мешки под глазами.
      const tired = Math.min(1, Math.max(0, (0.55 - e) * 3))
      if (tired > 0) out += line(`M${x - 13} ${-4 + drop - 13 * open}h26`, 6, INK, tired) + line(`M${x - 8} ${14 + drop}q8 5 16 0`, 3.5, FUR[1], tired)
    }
    const fierce = Math.max(0, e - 0.7) * 12
    const sad = Math.max(0, 0.5 - e) * 14
    out += line(`M${x - k * 13} ${-28 + fierce - sad}Q${x} -34 ${x + k * 13} ${-28 - fierce * 0.6 + sad}`, 7)
  }
  const blush = Math.min(0.55, 0.15 + fat * 0.3 + Math.max(0, e - 0.6) * 0.6)
  for (const k of [-1, 1]) out += `<ellipse cx="${k * (width - 22)}" cy="26" rx="13" ry="8" fill="${PINK}" opacity="${blush}"/>`
  out += `<path d="M-15 10Q0 3 15 10Q15 22 0 27Q-15 22 -15 10Z" fill="${NOSE}"/><ellipse cx="-5" cy="12" rx="5" ry="2.6" fill="#fff" opacity=".55"/>`
  if (e > 0.78 || outfit.happy) {
    const wide = 14 + 9 * Math.min(1, outfit.happy ? 1 : (e - 0.78) * 5)
    out +=
      `<path d="M${-wide} 36Q0 44 ${wide} 36Q${wide - 3} 58 0 58Q${3 - wide} 58 ${-wide} 36Z" fill="#7c2f33" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>` +
      '<path d="M-9 52Q0 45 9 52Q6 57 0 57Q-6 57 -9 52Z" fill="#ef8a80"/>'
  } else {
    const curve = (e - 0.4) * 22
    out += line(`M0 27V37M-17 ${39 - curve * 0.3}Q-9 ${39 + curve * 0.6} 0 37Q9 ${39 + curve * 0.6} 17 ${39 - curve * 0.3}`, 5)
  }
  return out
}

function drawHeadwear(outfit: HeroOutfit, width: number): string {
  const has = (name: (typeof outfit.accessories)[number]) => outfit.accessories.includes(name)
  let out = ''
  if (has('headband')) {
    out += `<path d="M${-width + 11} -38Q0 -62 ${width - 11} -38L${width - 4} -20Q0 -44 ${-width + 4} -20Z" fill="${outfit.top[0]}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`
  }
  if (has('glasses')) {
    out +=
      `<g fill="#fff" fill-opacity=".22" stroke="${INK}" stroke-width="5.5"><rect x="-58" y="-24" width="46" height="38" rx="13"/><rect x="12" y="-24" width="46" height="38" rx="13"/></g>` +
      line('M-12 -8h24', 5.5)
  }
  if (has('headphones')) {
    out += `<path d="M${-width + 2} 2Q${-width - 4} -86 0 -86Q${width + 4} -86 ${width - 2} 2" fill="none" stroke="${INK}" stroke-width="15"/><path d="M${-width + 2} 2Q${-width - 4} -86 0 -86Q${width + 4} -86 ${width - 2} 2" fill="none" stroke="#e2553f" stroke-width="7"/>`
    for (const k of [-1, 1]) out += rect(k * width - 13, -22, 26, 50, '#e2553f', 11, 5)
  }
  if (has('santa')) {
    out +=
      `<path d="M-58 -52Q-30 -128 38 -112Q82 -100 86 -58Q66 -84 52 -74L56 -50Z" fill="#d8413a" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>` +
      rect(-66, -64, 130, 24, '#fbf7ee', 12, 5) +
      circle(87, -52, 13, '#fbf7ee', 5)
  } else if (has('crown')) {
    out +=
      `<path d="M-38 -66L-46 -108L-20 -88L0 -118L20 -88L46 -108L38 -66Q0 -78 -38 -66Z" fill="#f7c948" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>` +
      circle(0, -84, 6, '#e2553f')
  }
  return out
}

function drawHead(body: HeroBody, outfit: HeroOutfit, slump: number): string {
  const { fat, energy } = body
  const w = 82 + 11 * fat
  const jowl = 7 * fat
  let out = ''
  for (const k of [-1, 1]) {
    const x = k * (w - 24)
    const y = -58 + (1 - energy) * 14
    out += part(ellipse(x, y, 27, 27), FUR, { shift: 6 }) + `<circle cx="${x - k * 2}" cy="${y + 4}" r="14" fill="${PINK}"/>`
  }
  const contour: Point[] = [[0, -74], [46, -66], [w - 8, -34], [w, 6], [w + 4 + jowl, 34], [w - 18 + 6 * fat, 60], [44, 73 + 4 * fat], [0, 77 + 4 * fat]]
  const mirrored = contour.slice(1, -1).reverse().map(([x, y]): Point => [-x, y])
  out += part(smooth([...contour, ...mirrored]), FUR, {
    shift: 10,
    inner: [-34, 34].map((x) => `<path d="${ellipse(x, -6, 30, 34)}" fill="${BELLY}" opacity=".28"/>`).join(''),
  })
  if (!outfit.accessories.includes('santa')) out += line('M-12 -72q4 -16 14 -17M2 -72q6 -13 17 -12', 6)
  out += drawFace(body, outfit, w) + drawHeadwear(outfit, w)
  return `<g transform="translate(${CX} ${132 + slump * 1.5}) rotate(${(1 - energy) * 3})">${out}</g>`
}

function drawScarf(slump: number): string {
  const y = 214 + slump
  return (
    part(tube([[CX + 34, y + 6, 13], [CX + 44, y + 40, 14], [CX + 40, y + 74, 15]]), ['#d8413a', '#a92f2c'], { shift: 4, inner: line(`M${CX + 20} ${y + 62}h50`, 6, '#fbf7ee') }) +
    part(smooth([[CX - 66, y - 4], [CX, y + 10], [CX + 66, y - 4], [CX + 62, y + 20], [CX, y + 34], [CX - 62, y + 20]]), ['#d8413a', '#a92f2c'], { shift: 4 })
  )
}

/** Медведь: рисунок целиком задаётся числами тела и нарядом. */
export function drawBear(body: HeroBody, outfit: HeroOutfit): string {
  const frame = frameOf(body)
  // Живот нависает над поясом, а футболка его закрывает — тогда штаны рисуются раньше корпуса.
  const pelvisUnder = body.fat > 0.4 || isCovered(outfit.wear)
  let out = `<ellipse cx="${CX}" cy="${GROUND + 3}" rx="${92 + 30 * body.fat + 14 * body.legs}" ry="13" fill="#1d1424" opacity=".22"/>`
  out += drawLegs(body, outfit)
  if (outfit.pose !== 'laptop') out += drawArm(-1, body, outfit, frame) + drawArm(1, body, outfit, frame)
  if (pelvisUnder) out += drawPelvis(outfit, body, frame)
  out += drawTorso(body, outfit, frame)
  if (!pelvisUnder) out += drawPelvis(outfit, body, frame)
  if (outfit.pose === 'laptop') {
    out += drawArm(-1, body, outfit, frame) + drawArm(1, body, outfit, frame) + drawLaptop(frame.slump, 21 + 4 * body.arms)
  }
  out += drawHandOnHip(-1, body, outfit, frame) + drawHandOnHip(1, body, outfit, frame)
  if (outfit.accessories.includes('scarf')) out += drawScarf(frame.slump)
  out += drawHead(body, outfit, frame.slump)
  if (outfit.pose === 'flex' && outfit.prop !== 'none') {
    const [x, y] = placed(armAxis('flex', body, frame), 1)[4]
    out += drawProp(outfit, x, y) + part(ellipse(x, y, 17, 15), FUR, { shift: 5 })
  }
  if (outfit.sparkles) out += spark(66, 86, 13) + spark(334, 104, 16) + spark(330, 330, 10) + spark(62, 316, 9)
  return out
}
