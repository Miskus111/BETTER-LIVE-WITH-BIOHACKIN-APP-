import { describe, expect, it } from 'vitest'
import { recoveryHistory } from './recovery'

describe('recoveryHistory', () => {
  it('lines days up oldest first, counts a night for the morning after, and averages the weeks', () => {
    const r = recoveryHistory(
      [{ night_of: '2026-11-30', duration_min: 450 }],
      [
        { logged_on: '2026-12-01', steps: 9000, resting_hr: 58, hrv_ms: null, water_ml: null },
        { logged_on: '2026-11-22', steps: 5000, resting_hr: 62, hrv_ms: null, water_ml: null },
      ],
      '2026-12-01',
      14,
    )
    expect(r.days[0]).toBe('2026-11-18')
    expect(r.days.at(-1)).toBe('2026-12-01')
    const sleep = r.metrics.find((m) => m.key === 'sleep')!
    expect(sleep.values.at(-1)).toBe(7.5)
    expect(sleep.latest).toBe(7.5)
    const steps = r.metrics.find((m) => m.key === 'steps')!
    expect(steps.avg7).toBe(9000)
    expect(steps.avgPrev7).toBe(5000)
    const hrv = r.metrics.find((m) => m.key === 'hrv')!
    expect(hrv).toMatchObject({ avg7: null, avgPrev7: null, latest: null })
  })
})
