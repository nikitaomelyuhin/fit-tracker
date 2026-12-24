import { circle, gradient, INK, line, mixColor, nextClipId, shape } from './svg'

/** Силуэт машины сбоку, носом вправо. Все размеры — от задней нижней точки. */
interface CarShape {
  length: number
  /** Высота линии окон, крыши. */
  belt: number
  roof: number
  /** Крыша и стойки: низ заднего стекла, верх сзади, верх спереди, низ лобового. */
  cabin: [number, number, number, number]
  /** Высота кромки капота у фары. */
  nose: number
  wheel: number
  /** Оси колёс. */
  axles: [number, number]
  color: string
  rim: string
  /** Светодиодная полоса и хром. */
  premium: boolean
}

const HATCH: CarShape = { length: 212, belt: 54, roof: 88, cabin: [6, 26, 112, 160], nose: 42, wheel: 19, axles: [42, 170], color: '#8b929c', rim: '#a7adb6', premium: false }
const SEDAN: CarShape = { length: 246, belt: 54, roof: 86, cabin: [30, 76, 138, 184], nose: 44, wheel: 22, axles: [50, 198], color: '#33507a', rim: '#c9ced6', premium: false }
const CROSSOVER: CarShape = { length: 244, belt: 66, roof: 104, cabin: [8, 36, 140, 184], nose: 54, wheel: 25, axles: [48, 196], color: '#e6e8ec', rim: '#d5dae2', premium: true }
const COUPE_SUV: CarShape = { length: 262, belt: 70, roof: 106, cabin: [10, 70, 146, 196], nose: 57, wheel: 28, axles: [52, 210], color: '#1b1e26', rim: '#c9b07a', premium: true }

/** Нынешняя и три ступени из «Уровня жизни». */
export const MY_CARS: CarShape[] = [HATCH, SEDAN, CROSSOVER, COUPE_SUV]
export const WIFE_CARS: CarShape[] = [
  { ...CROSSOVER, color: '#b9c0ca' },
  { ...COUPE_SUV, color: '#f0eee9', rim: '#2a2d35' },
  { ...COUPE_SUV, color: '#6d1f2c', rim: '#d5dae2' },
]

function drawWheel(x: number, y: number, radius: number, rim: string): string {
  let spokes = ''
  for (let i = 0; i < 5; i++) {
    const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2
    spokes += `M${x} ${y}L${(x + radius * 0.58 * Math.cos(angle)).toFixed(1)} ${(y + radius * 0.58 * Math.sin(angle)).toFixed(1)}`
  }
  return circle(x, y, radius, '#14161c', 2.5) + circle(x, y, radius * 0.66, mixColor(rim, '#14161c', 0.62)) + line(spokes, radius * 0.17, rim) + circle(x, y, radius * 0.15, rim)
}

export function drawCar(car: CarShape, x: number, ground: number): string {
  const { length: l, belt, roof, cabin, nose, wheel, axles } = car
  const at = (dx: number, up: number) => `${(x + dx).toFixed(1)} ${(ground - up).toFixed(1)}`
  const low = 15
  const body =
    `M${at(4, low + 6)}Q${at(0, belt * 0.7)} ${at(cabin[0], belt)}Q${at(cabin[0] + (cabin[1] - cabin[0]) * 0.45, roof - 4)} ${at(cabin[1], roof - 2)}` +
    `Q${at((cabin[1] + cabin[2]) / 2, roof + 4)} ${at(cabin[2], roof - 2)}Q${at(cabin[2] + 18, roof - 8)} ${at(cabin[3], belt + 1)}` +
    `Q${at(l - 22, belt - 1)} ${at(l - 6, nose)}Q${at(l + 2, nose - 14)} ${at(l - 1, low + 4)}Q${at(l - 2, low - 3)} ${at(l - 12, low - 3)}H${(x + 12).toFixed(1)}Q${at(3, low - 3)} ${at(4, low + 6)}Z`
  const glass =
    `M${at(cabin[0] + 12, belt + 1)}Q${at(cabin[0] + (cabin[1] - cabin[0]) * 0.65, roof - 9)} ${at(cabin[1] + 5, roof - 8)}` +
    `Q${at((cabin[1] + cabin[2]) / 2, roof - 3)} ${at(cabin[2] - 1, roof - 8)}Q${at(cabin[2] + 12, roof - 13)} ${at(cabin[3] - 9, belt + 1)}Z`
  const paint = gradient([[0, mixColor(car.color, '#ffffff', 0.35)], [0.42, car.color], [0.55, mixColor(car.color, '#ffffff', 0.12)], [1, mixColor(car.color, '#05060a', 0.55)]])
  const tint = gradient([[0, '#8fa6c4'], [0.5, '#2c3850'], [1, '#141a28']])
  const clip = nextClipId()
  const pillar = cabin[1] + (cabin[2] - cabin[1]) * 0.52
  let out = `<ellipse cx="${x + l / 2}" cy="${ground + 2}" rx="${l / 2 + 8}" ry="8" fill="#0b0d16" opacity=".45"/>`
  out += paint.def + tint.def + shape(body, paint.fill, 3)
  out += shape(glass, tint.fill, 2)
  out += `<clipPath id="${clip}"><path d="${glass}"/></clipPath><g clip-path="url(#${clip})"><path d="M${at(cabin[2] - 34, roof)}l14 0 -26 60h-14z" fill="#fff" opacity=".16"/>${line(`M${at(pillar, belt)}V${ground - roof}`, 5, mixColor(car.color, '#05060a', 0.6))}</g>`
  // Двери, ручки, подштамповка.
  out += line(`M${at(pillar, belt - 1)}V${ground - low - 4}M${at(cabin[0] + 34, belt - 1)}Q${at(cabin[0] + 30, belt - 20)} ${at(axles[0] + wheel + 4, low + 14)}M${at(cabin[3] - 14, belt - 1)}V${ground - low - 6}`, 1.6, INK, 0.5)
  out += line(`M${at(pillar + 8, belt - 9)}h14M${at(cabin[0] + 44, belt - 9)}h14`, 2.4, car.premium ? '#e4e7ec' : INK, 0.8)
  out += line(`M${at(18, belt - 16)}Q${at(l / 2, belt - 13)} ${at(l - 26, nose - 8)}`, 1.6, '#ffffff', 0.3)
  // Свет: спереди фара, сзади — стоп-сигнал.
  out += shape(`M${at(l - 7, nose - 3)}l-20 -1 6 8 14 1z`, '#fdf6dc', 1.8) + shape(`M${at(3, belt - 9)}l13 1 -3 8 -11 0z`, '#d23a3f', 1.8)
  if (car.premium) out += line(`M${at(l - 9, nose - 12)}l3 -14`, 3, '#cfd4dc') + line(`M${at(axles[0] + wheel + 8, low + 1)}H${x + axles[1] - wheel - 8}`, 2, car.rim, 0.9)
  for (const axle of axles) out += `<path d="M${at(axle - wheel - 5, low - 3)}a${wheel + 5} ${wheel + 5} 0 0 1 ${2 * wheel + 10} 0z" fill="#0c0e14"/>` + drawWheel(x + axle, ground - wheel + 2, wheel, car.rim)
  return out
}
