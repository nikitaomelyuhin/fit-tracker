/** Мелкие кирпичики рисунка: сглаженный контур, «трубка» (рука, нога), заливка с тенью. */

export type Point = [x: number, y: number]
/** Точка трубки: координаты и полуширина. */
export type TubePoint = [x: number, y: number, radius: number]

export const INK = '#38211f'

const round = (value: number) => Math.round(value * 10) / 10

/** Замкнутая плавная линия через точки (сплайн Катмулла — Рома). */
export function smooth(points: Point[]): string {
  const count = points.length
  let path = `M${round(points[0][0])} ${round(points[0][1])}`
  for (let i = 0; i < count; i++) {
    const a = points[(i - 1 + count) % count]
    const b = points[i]
    const c = points[(i + 1) % count]
    const d = points[(i + 2) % count]
    path += `C${round(b[0] + (c[0] - a[0]) / 6)} ${round(b[1] + (c[1] - a[1]) / 6)} ${round(c[0] - (d[0] - b[0]) / 6)} ${round(c[1] - (d[1] - b[1]) / 6)} ${round(c[0])} ${round(c[1])}`
  }
  return `${path}Z`
}

/** Контур вокруг осевой линии с меняющейся толщиной. */
export function tube(axis: TubePoint[]): string {
  const left: Point[] = []
  const right: Point[] = []
  let first: Point = [0, 0]
  let last: Point = [0, 0]
  axis.forEach(([x, y, radius], i) => {
    const from = axis[Math.max(0, i - 1)]
    const to = axis[Math.min(axis.length - 1, i + 1)]
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
    const tx = (to[0] - from[0]) / length
    const ty = (to[1] - from[1]) / length
    left.push([x - ty * radius, y + tx * radius])
    right.unshift([x + ty * radius, y - tx * radius])
    if (i === 0) first = [x - tx * radius * 0.9, y - ty * radius * 0.9]
    if (i === axis.length - 1) last = [x + tx * radius * 0.9, y + ty * radius * 0.9]
  })
  return smooth([...left, last, ...right, first])
}

export function ellipse(x: number, y: number, rx: number, ry: number): string {
  return `M${round(x - rx)} ${round(y)}a${round(rx)} ${round(ry)} 0 1 0 ${round(2 * rx)} 0a${round(rx)} ${round(ry)} 0 1 0 ${round(-2 * rx)} 0Z`
}

export function line(path: string, width = 4, color = INK, opacity = 1): string {
  return `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${round(opacity * 10) / 10}"/>`
}

export function rect(x: number, y: number, width: number, height: number, fill: string, radius = 0, outline = 0): string {
  const stroke = outline ? ` stroke="${INK}" stroke-width="${outline}" stroke-linejoin="round"` : ''
  return `<rect x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}" rx="${radius}" fill="${fill}"${stroke}/>`
}

export function shape(path: string, fill: string, outline = 4): string {
  const stroke = outline ? ` stroke="${INK}" stroke-width="${outline}" stroke-linejoin="round"` : ''
  return `<path d="${path}" fill="${fill}"${stroke}/>`
}

export function circle(x: number, y: number, radius: number, fill: string, outline = 0): string {
  return shape(ellipse(x, y, radius, radius), fill, outline)
}

let clipCounter = 0
export function nextClipId(): string {
  clipCounter += 1
  return `hero-clip-${clipCounter}`
}

/** Деталь с обводкой и мягкой тенью справа снизу; inner рисуется внутри контура. */
export function part(path: string, colors: readonly [string, string], options: { shift?: number; inner?: string } = {}): string {
  const id = nextClipId()
  const shift = options.shift ?? 9
  return (
    `<path d="${path}" fill="${colors[1]}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>` +
    `<clipPath id="${id}"><path d="${path}"/></clipPath><g clip-path="url(#${id})">` +
    `<path d="${path}" fill="${colors[0]}" transform="translate(${-shift} ${-shift * 0.7})"/>${options.inner ?? ''}</g>` +
    `<path d="${path}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`
  )
}

/** Четырёхконечная искра. */
export function spark(x: number, y: number, size: number): string {
  const k = size - 2
  return `<path d="M${x} ${y - size}q2 ${k} ${size} ${size}q${-k} 2 ${-size} ${size}q-2 ${-k} ${-size} ${-size}q${k} -2 ${size} ${-size}z" fill="#ffe27a"/>`
}
