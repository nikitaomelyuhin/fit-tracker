const NUMBER_FORMAT = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })

/** 1 234 567,5 — с пробелами по разрядам и запятой. */
export function formatLifeNumber(value: number): string {
  return NUMBER_FORMAT.format(value)
}

/** Процент для показа: целый, без «-0». */
export function formatLifePercent(value: number): string {
  return `${Math.round(value) || 0}%`
}
