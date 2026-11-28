import { describe, expect, it } from 'vitest'
import { yesterdaysMeal } from './yesterday'

const row = (logged_on: string, meal: string, title: string, grams: number) => ({
  logged_on,
  meal,
  title,
  grams,
})
const known = (id: string) => id !== 'gone'

describe("yesterday's meal", () => {
  it('takes only yesterday and only that meal, with the amounts eaten', () => {
    const rows = [
      row('2026-11-24', 'breakfast', 'Ovesné vločky|oats', 60),
      row('2026-11-24', 'breakfast', 'Banán|banana', 120),
      row('2026-11-24', 'lunch', 'Polévka|soup', 300),
      row('2026-11-23', 'breakfast', 'Jogurt|yogurt', 150),
    ]
    expect(yesterdaysMeal(rows, 'breakfast', '2026-11-25', known)).toEqual([
      { id: 'oats', grams: 60 },
      { id: 'banana', grams: 120 },
    ])
  })
  it('skips hand-typed entries, unknown foods and zero amounts', () => {
    const rows = [
      row('2026-11-24', 'snack', 'Babiččin koláč', 100),
      row('2026-11-24', 'snack', 'Něco|gone', 100),
      row('2026-11-24', 'snack', 'Jablko|apple', 0),
    ]
    expect(yesterdaysMeal(rows, 'snack', '2026-11-25', known)).toEqual([])
  })
})
