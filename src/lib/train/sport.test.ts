import { describe, expect, it } from 'vitest'
import { hrZones, pace, sportSessionSchema, zoneOf } from './sport'

describe('sport sessions', () => {
  it('computes pace', () => {
    expect(pace(50, 10)).toBe('5:00')
    expect(pace(27, 5)).toBe('5:24')
    expect(pace(30, null)).toBeNull()
  })
  it('estimates HR zones with Tanaka', () => {
    const r = hrZones(30)
    expect(r.max).toBe(187)
    expect(r.zones[1]).toEqual([112, 131])
  })
  it('puts an average heart rate into its zone (max 187 at 30)', () => {
    expect(zoneOf(120, 30)).toBe(2)
    expect(zoneOf(150, 30)).toBe(3) // 80 % of max is the top of zone 3
    expect(zoneOf(155, 30)).toBe(4)
    expect(zoneOf(195, 30)).toBe(5) // above the estimated max still counts as the top zone
    expect(zoneOf(80, 30)).toBeNull() // below zone 1
    expect(zoneOf(null, 30)).toBeNull()
    expect(zoneOf(140, null)).toBeNull()
  })
  it('validates sessions', () => {
    expect(
      sportSessionSchema.safeParse({
        sport: 'running',
        durationMin: '45',
        distanceKm: '8.5',
        avgHr: '',
        rpe: '6',
        notes: '',
      }).success,
    ).toBe(true)
    expect(
      sportSessionSchema.safeParse({
        sport: 'running',
        durationMin: '0',
        distanceKm: '',
        avgHr: '',
        rpe: '6',
        notes: '',
      }).success,
    ).toBe(false)
  })
})
