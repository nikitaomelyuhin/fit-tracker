import dayjs from 'dayjs'

const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
]

const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
]

const WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота']

/** Сегодняшняя дата в формате YYYY-MM-DD (для input[type=date] и БД). */
export function todayISO(): string {
  return dayjs().format('YYYY-MM-DD')
}

/** Человеческий формат: «30 авг» (месяц текстом, без года). */
export function formatHuman(date: string): string {
  const d = dayjs(date)
  return `${d.date()} ${MONTHS_SHORT[d.month()]}`
}

/** Прибавить дни к дате (ISO). */
export function addDays(dateISO: string, days: number): string {
  return dayjs(dateISO).add(days, 'day').format('YYYY-MM-DD')
}

/** Число дней между датами (to - from). */
export function daysBetween(fromISO: string, toISO: string): number {
  return dayjs(toISO).diff(dayjs(fromISO), 'day')
}

/** ISO-дата среды, с которой начинается неделя, содержащая указанную дату (среда → вторник). */
export function weekStartFor(dateISO: string): string {
  const d = dayjs(dateISO)
  const offset = (d.day() - 3 + 7) % 7 // 3 = среда
  return d.subtract(offset, 'day').format('YYYY-MM-DD')
}

/** ISO-дата среды текущей недели. */
export function currentWeekStartISO(): string {
  return weekStartFor(todayISO())
}

/** ISO-дата понедельника недели, содержащей дату (обычная неделя пн → вс). */
export function mondayOf(dateISO: string): string {
  const d = dayjs(dateISO)
  const offset = (d.day() + 6) % 7 // 1 = понедельник
  return d.subtract(offset, 'day').format('YYYY-MM-DD')
}

/**
 * Неделя пн → вс по её понедельнику: «7–13 дек», «30 ноя – 6 дек».
 * Неделя не этого года — с годом: «22–28 дек 2025».
 */
export function formatWeekRange(mondayISO: string, todayISO: string): string {
  const start = dayjs(mondayISO)
  const end = start.add(6, 'day')
  const year = end.year() === dayjs(todayISO).year() ? '' : ` ${end.year()}`
  if (start.month() === end.month()) return `${start.date()}–${end.date()} ${MONTHS_SHORT[end.month()]}${year}`
  return `${start.date()} ${MONTHS_SHORT[start.month()]} – ${end.date()} ${MONTHS_SHORT[end.month()]}${year}`
}

/** Все даты от from до to включительно (ISO). Пусто, если from > to. */
export function datesInRange(fromISO: string, toISO: string): string[] {
  const dates: string[] = []
  for (let date = fromISO; date <= toISO; date = addDays(date, 1)) dates.push(date)
  return dates
}

const WEEKDAYS_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']

/** Короткий день недели: «Пн». */
export function weekdayShort(dateISO: string): string {
  return WEEKDAYS_SHORT[dayjs(dateISO).day()]
}

const MONTHS_NOMINATIVE = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
]

/** Месяц даты в виде YYYY-MM. */
export function monthOf(dateISO: string): string {
  return dateISO.slice(0, 7)
}

/** Сдвинуть месяц (YYYY-MM) на n месяцев. */
export function addMonths(month: string, count: number): string {
  return dayjs(`${month}-01`).add(count, 'month').format('YYYY-MM')
}

/** «Декабрь 2026» — заголовок календаря месяца. */
export function formatMonthTitle(month: string): string {
  const d = dayjs(`${month}-01`)
  return `${MONTHS_NOMINATIVE[d.month()]} ${d.year()}`
}

/** «Сегодня» / «Вчера» / «Завтра», иначе «30 авг» — для чипов дат в формах. */
export function relativeDayLabel(dateISO: string): string {
  const diff = daysBetween(todayISO(), dateISO)
  if (diff === 0) return 'Сегодня'
  if (diff === -1) return 'Вчера'
  if (diff === 1) return 'Завтра'
  return formatHuman(dateISO)
}

/** Полная дата с днём недели: «вторник, 17 ноября». */
export function formatLongWithWeekday(dateISO: string): string {
  const d = dayjs(dateISO)
  return `${WEEKDAYS[d.day()]}, ${d.date()} ${MONTHS_GENITIVE[d.month()]}`
}
