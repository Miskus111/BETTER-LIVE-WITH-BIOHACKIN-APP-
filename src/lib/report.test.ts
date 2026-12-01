import { describe, expect, it } from 'vitest'
import { buildReport } from './report'

describe('buildReport', () => {
  it('sums 30 days: weight trend, training time, latest out-of-range labs and the supplements', () => {
    const r = buildReport({
      today: '2026-12-01',
      weighIns: [
        { date: '2026-10-31', weightKg: 82 },
        { date: '2026-12-01', weightKg: 80 },
      ],
      sleep: [],
      recovery: [],
      workouts: [
        { started_at: '2026-11-30T17:00:00Z', finished_at: '2026-11-30T17:50:00Z' },
        { started_at: '2026-11-28T17:00:00Z', finished_at: null },
      ],
      sports: [{ duration_min: 40 }],
      labs: [
        { marker: 'ferritin', value: '12', unit: 'ug/l', flag: 'low', taken_on: '2026-11-20' },
        { marker: 'ferritin', value: '9', unit: 'ug/l', flag: 'low', taken_on: '2026-09-01' },
        { marker: 'glucose', value: 5.1, unit: 'mmol/l', flag: 'normal', taken_on: '2026-11-20' },
      ],
      supplements: ['omega-3', 'vitamin-d3', 'omega-3'],
    })
    expect(r.from).toBe('2026-11-02')
    expect(r.weight).toMatchObject({ current: 80, change30: -2, weighIns: 1 })
    expect(r.training).toEqual({ workouts: 2, minutes: 90, sports: 1 })
    expect(r.labs).toEqual([
      { marker: 'ferritin', value: 12, unit: 'ug/l', flag: 'low', takenOn: '2026-11-20' },
    ])
    expect(r.supplements).toEqual(['omega-3', 'vitamin-d3'])
    expect(r.recovery.map((m) => m.key)).toEqual(['sleep', 'steps', 'resting_hr', 'hrv', 'water'])
  })
})
