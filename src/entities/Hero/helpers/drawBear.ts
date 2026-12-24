import type { HeroBody, HeroCoat, HeroOutfit, HeroWear } from '../model/types'
import { circle, ellipse, INK, line, nextClipId, part, rect, smooth, tube, type Point, type TubePoint } from './svg'

/** Краски рисунка (не интерфейса) — поэтому здесь, а не в токенах. */
const PINK = '#c9766a'
const NOSE = '#3a2424'

const CX = 200
/** Линия, на которой стоят лапы. */
const GROUND = 448

const LONG_SLEEVE: HeroWear[] = ['longsleeve', 'hoodie', 'shirt', 'blazer', 'suit', 'tuxedo']
const FORMAL: HeroWear[] = ['shirt', 'blazer', 'suit', 'tuxedo']
const JACKET: HeroWear[] = ['blazer', 'suit', 'tuxedo']
/** Верх закрывает живот и пресс. */
const isCovered = (wear: HeroWear) => wear !== 'shorts' && wear !== 'tank'

type Side = -1 | 1
type ArmKind = 'hang' | 'hips' | 'thumb' | 'flex' | 'crossed' | 'pockets' | 'carry'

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
  const isDress = outfit.wear === 'dress'
  const long = isCovered(outfit.wear) && !isDress
  const foot = FORMAL.includes(outfit.wear)
    ? (['#3a2a26', '#231917'] as const)
    : long || outfit.wear === 'tank'
      ? (['#f1eee8', '#c4beb4'] as const)
      : outfit.coat.fur
  let out = ''
  for (const k of [-1, 1] as Side[]) {
    if (!long) {
      out += part(tube([[CX + k * (offset + 4), 396, width - 8], [CX + k * (offset + 6), 424, width - 8]]), outfit.coat.fur)
    }
    if (!isDress) out += part(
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
    if (foot === outfit.coat.fur) for (const toe of [-9, 3, 15]) out += line(`M${CX + k * (offset + toe + 5)} ${GROUND - 4}v-8`)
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
    // Предплечье уходит через грудь к другой руке.
    case 'crossed':
      return [[x, y + 4, deltoid], [x + 15 + 4 * fat, y + 38, upper], [x + 6 + 5 * fat, y + 70, lower + 1], [x * 0.35, y + 64, lower], [-x * 0.42, y + 52, lower - 2]]
    case 'pockets': {
      const out = Math.max(0, frame.belly - frame.shoulder)
      return [[x, y + 4, deltoid], [x + 16 + out * 0.6, y + 44, upper], [x + 20 + out, y + 78, lower + 1], [waist + 5, y + 108, lower], [waist - 12, y + 126, lower - 3]]
    }
    case 'hips':
      return [[x, y + 4, deltoid], [x + 27 + 8 * fat, y + 36, upper], [x + 38 + 18 * fat, y + 62, lower + 1], [waist + 12, y + 88, lower], [waist - 6, y + 100, hand - 3]]
    case 'thumb':
    case 'carry':
      return [[x, y + 4, deltoid], [x + 22, y + 36, upper], [x + 34 + 6 * fat, y + 54, lower + 1], [x + 50, y + 34, lower], [x + 58, y + 10, hand]]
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

function drawDumbbell(x: number, y: number): string {
  return (
    rect(x - 38, y - 5, 76, 10, '#b9c0cc', 3, 2.5) +
    [-1, 1].map((k) => rect(x + k * 33 - 8, y - 22, 16, 44, '#23262e', 4, 3) + rect(x + k * 45 - 4, y - 14, 9, 28, '#3a3f4b', 3, 3)).join('')
  )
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
            outfit.coat.fur[1],
            strength,
          )
        : ''
    out += part(tube(axis.slice(0, 4)), outfit.coat.fur, { inner: biceps })
    if (outfit.wear === 'tee' || outfit.wear === 'polo') {
      const [x, y, r] = axis[0]
      out += part(tube([[x, y, r + 2], [x + (axis[1][0] - x) * 0.35, y + (axis[1][1] - y) * 0.35, r + 3], [x + (axis[1][0] - x) * 0.7, y + (axis[1][1] - y) * 0.7, upper + 4]]), outfit.top)
    }
  }
  if (kind === 'pockets') return out
  // Кисть скрещенных рук спрятана под другой; сверху видна только левая.
  if (kind === 'crossed' && side > 0) return out
  const wrist: Point = [(axis[3][0] + hand[0]) / 2, (axis[3][1] + hand[1]) / 2]
  if (kind === 'carry' && side > 0 && outfit.dumbbell) out += drawDumbbell(hand[0], hand[1])
  out += part(ellipse(hand[0], hand[1], hand[2], hand[2] * 0.95), outfit.coat.fur, { shift: 6 })
  if (outfit.watch && side < 0 && kind !== 'flex') out += circle(wrist[0], wrist[1], 8, '#d8b566', 3) + circle(wrist[0], wrist[1], 4.5, '#1c1f27')
  const [hx, hy, hr] = hand
  if (kind === 'thumb') {
    out += part(tube([[hx - side * 4, hy - 14, 9], [hx - side * 6, hy - 32, 8]]), outfit.coat.fur, { shift: 3 })
    out += line(`M${hx + side * 4} ${hy - 3}h${side * 14}M${hx + side * 4} ${hy + 7}h${side * 12}`, 3.5)
  } else if (kind === 'flex' || kind === 'carry' || kind === 'crossed') {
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
  return part(ellipse(x + side * 2, y, r, r - 2), outfit.coat.fur, { shift: 5 })
}

function drawPelvis(outfit: HeroOutfit, body: HeroBody, frame: Frame): string {
  const h = frame.hip + 5
  const isLong = isCovered(outfit.wear)
  const detail = isLong
    ? line(`M${CX - h + 12} 372q10 14 4 26M${CX + h - 12} 372q-10 14 -4 26`, 2.5, outfit.bottom[1])
    : line(`M${CX - 6} 366l-4 15M${CX + 6} 366l4 15`, 3, '#e9e6df')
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
    { shift: 6, inner: detail },
  )
}

function bellyFur(body: HeroBody, coat: HeroCoat, frame: Frame, top: number): string {
  const { belly, bellyShade } = coat
  const { fat, chest, abs } = body
  const w = frame.belly * 0.72
  const y = 316 - 4 * fat
  let out = `<path d="${smooth([[CX, top + 34], [CX + w * 0.82, top + 58], [CX + w, y], [CX + w * 0.7, 376], [CX, 392], [CX - w * 0.7, 376], [CX - w, y], [CX - w * 0.82, top + 58]])}" fill="${belly}"/>`
  const pecs = Math.min(1, (chest - 0.15) * 1.6)
  if (pecs > 0) {
    const p = frame.chest * 0.62
    out += line(`M${CX - p} ${top + 52}q${p * 0.45} ${13 + 8 * chest} ${p} 3q${p * 0.55} ${10 + 8 * chest} ${p} -3`, 4.5, bellyShade, pecs)
    out += line(`M${CX} ${top + 36}v24`, 4, bellyShade, pecs)
  }
  // Кубики проступают двумя путями: меньше жира и сильнее пресс.
  const cubes = Math.max(0, 1 - fat * 2) * (0.35 + 0.65 * abs)
  if (cubes > 0.05) {
    out += line(`M${CX} ${top + 72}V372`, 4.5, bellyShade, cubes)
    for (const row of [92, 116, 140]) {
      out += line(`M${CX - 30} ${top + row - 3}q14 8 26 2M${CX + 30} ${top + row - 3}q-14 8 -26 2`, 4.5, bellyShade, cubes)
    }
  }
  out += line(`M${CX - 4} ${346 + 6 * fat}q4 5 8 0`, 4.5, bellyShade, Math.max(0, 1 - cubes * 2))
  if (fat > 0.4) out += line(`M${CX - w * 0.62} 371q${w * 0.62} ${14 * fat} ${w * 1.24} 0`, 4.5, bellyShade, Math.min(1, (fat - 0.4) * 2))
  // Бока.
  if (fat > 0.65) out += line(`M${CX - frame.belly + 6} 338q14 9 24 2M${CX + frame.belly - 6} 338q-14 9 -24 2`, 4.5, coat.fur[1], (fat - 0.65) * 2.5)
  return out
}

function clothDetails(body: HeroBody, outfit: HeroOutfit, frame: Frame, top: number): string {
  const { wear } = outfit
  const [color, shade] = outfit.top
  let out = ''
  if (!JACKET.includes(wear)) {
    const pecs = Math.min(1, (body.chest - 0.15) * 1.5)
    if (pecs > 0 && wear !== 'dress') {
      const p = frame.chest * 0.6
      out += line(`M${CX - p} ${top + 54}q${p / 2} 15 ${p} 3q${p / 2} 12 ${p} -3`, 4, shade, pecs)
    }
    if (body.fat > 0.4) {
      const w = frame.belly * 0.7
      out += line(`M${CX - w} 354q${w} ${20 * body.fat} ${w * 2} 0`, 4, shade, Math.min(1, (body.fat - 0.4) * 3))
    }
  }
  const collar = (width: number, drop: number) =>
    `<path d="M${CX - width} ${top - 8}L${CX} ${top + drop}L${CX - width * 0.85} ${top + drop + 8}L${CX - width * 1.5} ${top + 4}ZM${CX + width} ${top - 8}L${CX} ${top + drop}L${CX + width * 0.85} ${top + drop + 8}L${CX + width * 1.5} ${top + 4}Z" fill="${color}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
  if (wear === 'polo') out += line(`M${CX} ${top + 26}v34`, 3, shade) + circle(CX, top + 44, 2.4, '#e9e6df') + collar(34, 28)
  if (wear === 'hoodie') out += line(`M${CX - 48} 326q-6 26 -14 44M${CX + 48} 326q6 26 14 44M${CX - 48} 326H${CX + 48}`, 3.5, shade) + line(`M${CX - 14} ${top + 20}v26M${CX + 14} ${top + 20}v26`, 3.5, '#e9e6df', 0.9)
  if (wear === 'shirt') {
    // Верхняя пуговица расстёгнута.
    out += `<path d="M${CX - 24} ${top - 8}h48L${CX} ${top + 50}z" fill="${outfit.coat.belly}"/>` + line(`M${CX} ${top + 50}V384`, 3, shade)
    for (const y of [72, 100, 128, 156]) out += circle(CX + 6, top + y, 2.2, shade)
    out += collar(32, 42)
  }
  if (wear === 'dress') out += `<path d="M${CX - 28} ${top - 8}Q${CX} ${top + 44} ${CX + 28} ${top - 8}Z" fill="${outfit.coat.belly}"/>` + line(`M${CX - 24} ${top + 2}Q${CX} ${top + 34} ${CX + 24} ${top + 2}`, 3, '#e3bf6c') + line(`M${CX - frame.belly} 300q${frame.belly} 16 ${2 * frame.belly} 0`, 4, shade)
  if (JACKET.includes(wear)) {
    const inner = wear === 'blazer' ? '#1f2229' : '#f3f0ea'
    out += `<path d="M${CX - 36} ${top - 8}h72L${CX} 318z" fill="${inner}"/>`
    if (wear === 'suit') out += `<path d="M${CX - 9} ${top + 12}h18l-5 12 8 48-12 18-12-18 8-48z" fill="#5c1f2b" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`
    if (wear === 'tuxedo') out += `<path d="M${CX} ${top + 26}l-20 -10v20zl20 -10v20z" fill="#15151b" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`
    const lapel = wear === 'tuxedo' ? '#0d0d12' : shade
    out += `<path d="M${CX - 36} ${top - 6}l-20 24 14 13-11 10L${CX} 320M${CX + 36} ${top - 6}l20 24-14 13 11 10L${CX} 320" fill="${lapel}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
    out += line(`M${CX} 320V384`, 3) + circle(CX + 8, 338, 3, '#d8b566')
    out += `<path d="M${CX + frame.chest * 0.55} ${top + 60}h20l-2-9-7 4-5-6z" fill="#f3f0ea"/>`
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
  if (outfit.wear === 'dress') half.splice(4, 3, [frame.belly - 4, 296], [frame.hip + 14, 350], [frame.hip + 26, 404], [frame.hip - 20, 412])
  const outline: Point[] = [[0, top - 6], ...half, [0, outfit.wear === 'dress' ? 416 : 386], ...half.slice().reverse().map(([x, y]): Point => [-x, y])]
  const path = smooth(outline.map(([x, y]): Point => [CX + x, y]))

  if (isCovered(outfit.wear)) return part(path, outfit.top, { shift: 11, inner: clothDetails(body, outfit, frame, top) })

  let out = part(path, outfit.coat.fur, { shift: 11, inner: bellyFur(body, outfit.coat, frame, top) })
  if (outfit.wear === 'tank') {
    const id = nextClipId()
    const n = 40 + 6 * body.shoulders
    const left = CX - frame.chest - 30
    const right = CX + frame.chest + 30
    const tank = `M${CX - n} ${top - 12}Q${CX - n + 2} ${top + 44} ${left} ${top + 58}V400H${right}V${top + 58}Q${CX + n - 2} ${top + 44} ${CX + n} ${top - 12}L${CX + n - 18} ${top - 12}Q${CX} ${top + 62} ${CX - n + 18} ${top - 12}Z`
    out +=
      `<clipPath id="${id}"><path d="${path}"/></clipPath><g clip-path="url(#${id})"><path d="${tank}" fill="${outfit.top[0]}" stroke="${INK}" stroke-width="3"/>${clothDetails(body, outfit, frame, top)}</g>` +
      `<path d="${path}" fill="none" stroke="${INK}" stroke-width="3.6"/>`
  }
  return out
}

function drawFace(body: HeroBody, outfit: HeroOutfit, width: number): string {
  const { energy: e, fat } = body
  const { fur, belly } = outfit.coat
  let out = part(smooth([[0, 2], [26, 7], [42, 27], [33, 49], [0, 58], [-33, 49], [-42, 27], [-26, 7]]), [belly, outfit.coat.bellyShade], { shift: 4 }).replace(/<path[^>]*fill="none"[^>]*\/>$/, '')
  // Спокойный взгляд: веко чуть прикрывает глаз, у уставшего — заметно ниже.
  const open = Math.min(1, 0.45 + e * 0.5)
  const drop = (1 - e) * 4
  for (const k of [-1, 1]) {
    const x = k * 34
    out +=
      `<ellipse cx="${x}" cy="${-3 + drop}" rx="9.5" ry="${12.5 * open}" fill="#17100f"/><circle cx="${x - 3}" cy="${-7 * open + drop}" r="${3.4 * open}" fill="#fff"/>` +
      line(`M${x - 12} ${-3 + drop - 11.5 * open}q12 -5 24 0`, 4.5)
    const tired = Math.min(1, Math.max(0, (0.55 - e) * 3))
    if (tired > 0) out += line(`M${x - 8} ${13 + drop}q8 5 16 0`, 3, fur[1], tired)
    if (outfit.lashes) out += line(`M${x + k * 10} ${-9 + drop}l${k * 8} -6M${x + k * 11} ${-4 + drop}l${k * 9} -2`, 3)
    const sad = Math.max(0, 0.5 - e) * 12
    const firm = outfit.lashes ? 0 : 3
    out += line(`M${x - k * 13} ${-24 + firm - sad}Q${x} ${-31} ${x + k * 14} ${-27 + sad}`, outfit.lashes ? 3.5 : 6)
  }
  if (outfit.lashes || fat > 0.9) for (const k of [-1, 1]) out += `<ellipse cx="${k * (width - 22)}" cy="24" rx="12" ry="7" fill="${PINK}" opacity=".35"/>`
  out += `<path d="M-14 9Q0 3 14 9Q14 20 0 25Q-14 20 -14 9Z" fill="#1e1413"/><ellipse cx="-4" cy="11" rx="5" ry="2.2" fill="#fff" opacity=".45"/>`
  if (outfit.happy) {
    out += `<path d="M-19 35Q0 43 19 35Q16 54 0 54Q-16 54 -19 35Z" fill="#5d2328" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M-15 38Q0 44 15 38L13 43Q0 48 -13 43Z" fill="#f7f3ec"/>`
  } else {
    // Полуулыбка: один уголок выше другого.
    const smile = (e - 0.35) * 13
    out += line(`M0 25V33M-15 ${36 - smile * 0.2}Q-7 ${37 + smile * 0.5} 0 35Q10 ${37 + smile * 0.5} 19 ${34 - smile * 0.6}`, 3.8)
  }
  return out
}

function drawHead(body: HeroBody, outfit: HeroOutfit, slump: number): string {
  const { fat, energy } = body
  const { fur, belly } = outfit.coat
  const w = 78 + 13 * fat
  const jowl = 7 * fat
  let out = ''
  for (const k of [-1, 1]) {
    const x = k * (w - 22)
    const y = -54 + (1 - energy) * 10
    out += part(ellipse(x, y, 23, 23), fur, { shift: 5 }) + `<circle cx="${x - k * 2}" cy="${y + 4}" r="12" fill="${fur[1]}"/>`
  }
  const contour: Point[] = [[0, -72], [44, -64], [w - 8, -34], [w, 4], [w + 2 + jowl, 32], [w - 20 + 7 * fat, 58], [42, 72 + 4 * fat], [0, 77 + 4 * fat]]
  const mirrored = contour.slice(1, -1).reverse().map(([x, y]): Point => [-x, y])
  out += part(smooth([...contour, ...mirrored]), fur, {
    shift: 9,
    inner: [-32, 32].map((x) => `<path d="${ellipse(x, -4, 26, 28)}" fill="${belly}" opacity=".2"/>`).join(''),
  })
  if (outfit.lashes) for (const k of [-1, 1]) out += circle(k * (w - 8), -30, 5.5, '#e3bf6c', 2.5)
  out += drawFace(body, outfit, w)
  // Голова меньше, чем у мультяшного медвежонка, — фигура читается взрослой.
  return `<g transform="translate(${CX} ${146 + slump * 1.5}) rotate(${(1 - energy) * 3}) scale(.88)">${out}</g>`
}

/** Медведь: рисунок целиком задаётся числами тела и нарядом. */
export function drawBear(body: HeroBody, outfit: HeroOutfit): string {
  const frame = frameOf(body)
  // Живот нависает над поясом, а верх его закрывает — тогда штаны рисуются раньше корпуса.
  const pelvisUnder = body.fat > 0.4 || isCovered(outfit.wear)
  const pelvis = outfit.wear === 'dress' ? '' : drawPelvis(outfit, body, frame)
  const arms = drawArm(1, body, outfit, frame) + drawArm(-1, body, outfit, frame)
  const isFront = outfit.pose === 'crossed'
  let out = `<ellipse cx="${CX}" cy="${GROUND + 2}" rx="${96 + 30 * body.fat + 14 * body.legs}" ry="11" fill="#0b0d16" opacity=".35"/>`
  out += drawLegs(body, outfit)
  if (!isFront) out += arms
  if (pelvisUnder) out += pelvis
  out += drawTorso(body, outfit, frame)
  if (!pelvisUnder) out += pelvis
  if (isFront) out += arms
  out += drawHandOnHip(-1, body, outfit, frame) + drawHandOnHip(1, body, outfit, frame)
  out += drawHead(body, outfit, frame.slump)
  if (outfit.pose === 'flex' && outfit.dumbbell) {
    const [x, y] = placed(armAxis('flex', body, frame), 1)[4]
    out += drawDumbbell(x, y) + part(ellipse(x, y, 17, 15), outfit.coat.fur, { shift: 5 })
  }
  return out
}
