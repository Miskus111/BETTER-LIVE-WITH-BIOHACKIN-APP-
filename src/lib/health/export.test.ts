import { describe, expect, it } from 'vitest'
import { buildHealthExport } from './export'

describe('buildHealthExport', () => {
  it('lists strength workouts and sport by start time and sums the food', () => {
    const e = buildHealthExport({
      date: '2026-12-01',
      workouts: [{ name: 'Push', started_at: '2026-12-01T17:00:00Z', finished_at: '2026-12-01T17:52:00Z' }],
      sports: [{ sport: 'running', started_at: '2026-12-01T06:30:00Z', duration_min: 40 }],
      food: [
        { kcal: '400', protein_g: '30.5', carbs_g: 40, fat_g: 10, fiber_g: 5 },
        { kcal: 250, protein_g: 12, carbs_g: '20.25', fat_g: 9, fiber_g: 0 },
      ],
      water_ml: 1800,
    })
    expect(e.workouts).toEqual([
      {
        name: 'running',
        kind: 'running',
        start: '2026-12-01T06:30:00Z',
        end: '2026-12-01T07:10:00.000Z',
        minutes: 40,
      },
      {
        name: 'Push',
        kind: 'strength',
        start: '2026-12-01T17:00:00Z',
        end: '2026-12-01T17:52:00Z',
        minutes: 52,
      },
    ])
    expect(e.nutrition).toEqual({ kcal: 650, protein_g: 42.5, carbs_g: 60.3, fat_g: 19, fiber_g: 5 })
    expect(e.water_ml).toBe(1800)
  })
})
