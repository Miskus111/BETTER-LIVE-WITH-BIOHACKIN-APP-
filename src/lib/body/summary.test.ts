import { describe, expect, it } from 'vitest'
import { bodySummary, sparkPoints } from './summary'

const days = (n: number, start = 80) =>
  Array.from({ length: n }, (_, i) => ({
    date: new Date(Date.parse('2026-10-01T00:00:00Z') + i * 864e5).toISOString().slice(0, 10),
    weightKg: start - i * 0.1,
  }))

describe('bodySummary', () => {
  it('gives the trend weight, the 30-day change and a sparkline of the last 30 days', () => {
    const s = bodySummary(days(60), ['2026-11-01', '2026-10-01'], '2026-11-29')
    expect(s.current).toBeCloseTo(74.4, 1)
    expect(s.lastDate).toBe('2026-11-29')
    expect(s.change30).toBe(-3)
    expect(s.perWeek).toBeCloseTo(-0.7, 1)
    expect(s.spark.length).toBe(31) // today and the 30 days before
    expect(s.photos).toBe(2)
    expect(s.lastPhoto).toBe('2026-11-01')
  })
  it('is empty without data', () => {
    const s = bodySummary([], [], '2026-11-29')
    expect(s).toMatchObject({ current: null, change30: null, spark: [], photos: 0, lastPhoto: null })
  })
})

describe('sparkPoints', () => {
  it('maps the highest value to the top and the lowest to the bottom', () => {
    expect(sparkPoints([2, 1], 100, 20, 0)).toBe('0,0 100,20')
  })
  it('draws a flat line in the middle and nothing for one point', () => {
    expect(sparkPoints([5, 5], 10, 20)).toBe('0,10 10,10')
    expect(sparkPoints([5], 10, 20)).toBe('')
  })
})
