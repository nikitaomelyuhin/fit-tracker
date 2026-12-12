import { describe, expect, it } from 'vitest'
import { goalForecastDays, goalProgress, parseProjectGoal } from './goal'

describe('Цель проекта', () => {
  it('без цели прогресса нет', () => {
    expect(goalProgress(600, null)).toBeNull()
  })

  it('считает, сколько осталось, и не уходит за 100%', () => {
    expect(goalProgress(30 * 60, 40 * 60)).toEqual({
      goalMinutes: 2400,
      doneMinutes: 1800,
      remainingMinutes: 600,
      overMinutes: 0,
      percent: 75,
      reached: false,
    })
    const over = goalProgress(45 * 60, 40 * 60)!
    expect(over.reached).toBe(true)
    expect(over.percent).toBe(100)
    expect(over.remainingMinutes).toBe(0)
    expect(over.overMinutes).toBe(300)
  })

  it('ровно цель — уже выполнена', () => {
    expect(goalProgress(2400, 2400)!.reached).toBe(true)
  })

  it('прогноз: остаток делится на средний темп и округляется вверх', () => {
    // 10 ч осталось, за 28 дней сделано 14 ч → 30 мин в день → 20 дней.
    expect(goalForecastDays(600, 14 * 60, 28)).toBe(20)
    expect(goalForecastDays(601, 14 * 60, 28)).toBe(21)
  })

  it('прогноза нет, если по проекту давно не работали; выполнено — 0 дней', () => {
    expect(goalForecastDays(600, 0, 28)).toBeNull()
    expect(goalForecastDays(0, 0, 28)).toBe(0)
  })

  it('поле цели: пусто — без цели, дробь через запятую, ноль и мусор — ошибка', () => {
    expect(parseProjectGoal('  ')).toEqual({ goalMinutes: null, error: null })
    expect(parseProjectGoal('40')).toEqual({ goalMinutes: 2400, error: null })
    expect(parseProjectGoal('12,5')).toEqual({ goalMinutes: 750, error: null })
    expect(parseProjectGoal('0').error).not.toBeNull()
    expect(parseProjectGoal('-3').error).not.toBeNull()
    expect(parseProjectGoal('abc').error).not.toBeNull()
    expect(parseProjectGoal('20000').error).not.toBeNull()
  })
})
