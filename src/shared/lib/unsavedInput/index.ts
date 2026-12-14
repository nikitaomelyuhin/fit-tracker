/**
 * Проверки «в форме есть несохранённое» от модулей, которые грузятся лениво.
 * Обновление PWA спрашивает и их: статически импортировать такую форму в
 * провайдер обновлений — значит затащить её в стартовый бандл.
 */
const checks = new Set<() => boolean>()

export function registerUnsavedInputCheck(check: () => boolean): void {
  checks.add(check)
}

export function hasRegisteredUnsavedInput(): boolean {
  for (const check of checks) if (check()) return true
  return false
}
