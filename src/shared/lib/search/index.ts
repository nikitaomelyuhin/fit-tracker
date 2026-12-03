/** Приводит строку к виду для поиска: без регистра и пробелов по краям, «ё» считается за «е». */
export function toSearchKey(value: string): string {
  return value.trim().toLocaleLowerCase('ru').replace(/ё/g, 'е')
}
