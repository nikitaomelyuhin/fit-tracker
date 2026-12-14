import { useDiaryEntryStore } from '@/entities/DiaryEntry'
import { DAILY_KCAL_TARGET } from '@/shared/config/pace'
import { estimateBodyFatPct } from '@/shared/lib/bodyFat'
import { todayISO } from '@/shared/lib/date'
import { useWeightLogStore } from './store'

/**
 * Оценка % жира на дату при заданном весе — модель «по дефициту» (см. estimateBodyFatPct):
 * сколько жира должно было уйти по факту питания с первого взвешивания. Одна на
 * «Путь к цели» и раздел «Жизнь», чтобы цифры везде совпадали.
 */
export function bodyFatEstimator(): (toDate: string, weight: number) => number | null {
  const weightLog = useWeightLogStore()
  const diary = useDiaryEntryStore()
  const start = weightLog.byDateAsc[0]
  if (!start) return () => null

  const weightByDate = new Map(weightLog.byDateAsc.map((w) => [w.date, w.weight]))
  const kcalByDate = new Map(diary.dailyKcalWithCheatAsc.map((d) => [d.date, d.kcal]))
  const fallbackKcal = diary.effectiveDailyKcal(DAILY_KCAL_TARGET)

  return (toDate, weight) =>
    estimateBodyFatPct({
      startDate: start.date,
      startWeight: start.weight,
      toDate,
      weightAtTarget: weight,
      weightAt: (date) => weightByDate.get(date) ?? weightLog.smoothedWeight,
      kcalAt: (date) => kcalByDate.get(date) ?? null,
      fallbackKcal,
    })
}

/** % жира сейчас — на сглаженном весе (или последнем, пока сглаживать не из чего). */
export function currentBodyFatPct(): number | null {
  const weightLog = useWeightLogStore()
  const currentWeight = weightLog.smoothedWeight ?? weightLog.byDateDesc[0]?.weight ?? null
  return currentWeight != null ? bodyFatEstimator()(todayISO(), currentWeight) : null
}
