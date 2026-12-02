import { describe, expect, it } from 'vitest'
import { readiness } from './readiness'

const TODAY = '2026-12-02'
const days = (n: number, f: (i: number) => { resting_hr: number | null; hrv_ms: number | null }) =>
  Array.from({ length: n }, (_, i) => ({
    logged_on: new Date(Date.parse('2026-12-01T00:00:00Z') - i * 864e5).toISOString().slice(0, 10),
    ...f(i),
  }))

describe('readiness', () => {
  it('is high after a long night with heart rate and HRV at the usual level', () => {
    const rec = [
      ...days(10, () => ({ resting_hr: 58, hrv_ms: 50 })),
      { logged_on: TODAY, resting_hr: 57, hrv_ms: 52 },
    ]
    const r = readiness([{ night_of: '2026-12-01', duration_min: 480 }], rec, TODAY)!
    expect(r.level).toBe('high')
    expect(r.score).toBeGreaterThanOrEqual(80)
  })
  it('drops after a short night with raised heart rate and low HRV, and says why', () => {
    const rec = [
      ...days(10, () => ({ resting_hr: 58, hrv_ms: 50 })),
      { logged_on: TODAY, resting_hr: 64, hrv_ms: 35 },
    ]
    const r = readiness([{ night_of: '2026-12-01', duration_min: 330 }], rec, TODAY)!
    expect(r.level).toBe('low')
    // −18 (HRV 30 % under), −18 (+6 bpm), −16 (5.5 h): largest effects first
    expect(r.factors.map((f) => f.points)).toEqual([-18, -18, -16])
    expect(r.score).toBe(28)
    expect(r.factors.find((f) => f.key === 'restingHr')).toMatchObject({
      points: -18,
      today: 64,
      baseline: 58,
    })
  })
  it('needs at least two signals and a few days of history', () => {
    expect(readiness([{ night_of: '2026-12-01', duration_min: 480 }], [], TODAY)).toBeNull()
    const short = [
      ...days(2, () => ({ resting_hr: 58, hrv_ms: 50 })),
      { logged_on: TODAY, resting_hr: 60, hrv_ms: 45 },
    ]
    expect(readiness([], short, TODAY)).toBeNull()
  })
})
