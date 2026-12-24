/** Мелкие кирпичики рисунка: сглаженный контур, «трубка» (рука, нога), заливка с тенью. */

export type Point = [x: number, y: number]
/** Точка трубки: координаты и полуширина. */
export type TubePoint = [x: number, y: number, radius: number]

export const INK = '#2a1a1c'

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

/** Смешать два цвета #rrggbb: 0 — первый, 1 — второй. */
export function mixColor(from: string, to: string, share: number): string {
  const channel = (color: string, at: number) => parseInt(color.slice(at, at + 2), 16)
  return `#${[1, 3, 5]
    .map((at) => Math.round(channel(from, at) + (channel(to, at) - channel(from, at)) * share).toString(16).padStart(2, '0'))
    .join('')}`
}

/** Градиент сверху вниз (или наискосок); возвращает определение и ссылку на него. */
export function gradient(stops: [offset: number, color: string, opacity?: number][], diagonal = false): { def: string; fill: string } {
  const id = nextClipId()
  const end = diagonal ? 'x1="0.1" y1="0" x2="0.75" y2="1"' : 'x1="0" y1="0" x2="0" y2="1"'
  const body = stops.map(([offset, color, opacity = 1]) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')
  return { def: `<linearGradient id="${id}" ${end}>${body}</linearGradient>`, fill: `url(#${id})` }
}

/** Деталь с тонким контуром: мягкий свет слева сверху, тень справа снизу; inner — внутри контура. */
export function part(path: string, colors: readonly [string, string], options: { shift?: number; inner?: string } = {}): string {
  const id = nextClipId()
  const shift = options.shift ?? 9
  const light = gradient([[0, mixColor(colors[0], '#ffffff', 0.16)], [0.45, colors[0]], [1, mixColor(colors[0], colors[1], 0.7)]], true)
  return (
    light.def +
    `<clipPath id="${id}"><path d="${path}"/></clipPath><path d="${path}" fill="${colors[1]}"/><g clip-path="url(#${id})">` +
    `<path d="${path}" fill="${light.fill}" transform="translate(${-shift} ${round(-shift * 0.6)})"/>${options.inner ?? ''}</g>` +
    `<path d="${path}" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>`
  )
}
