import { describe, expect, it } from 'vitest'
import { ringFraction, todayRings, trainingStreak, trainingWeek } from './rings'

describe('ringFraction', () => {
  it('is the share of the target, capped at a full ring', () => {
    expect(ringFraction({ value: 950, target: 1900 })).toBe(0.5)
    expect(ringFraction({ value: 2500, target: 1900 })).toBe(1)
  })
  it('stays empty without a target or without data', () => {
    expect(ringFraction({ value: 640, target: null })).toBe(0)
    expect(ringFraction({ value: 0, target: 140 })).toBe(0)
    expect(ringFraction({ value: -5, target: 140 })).toBe(0)
  })
})

describe('todayRings', () => {
  it('lists workouts, calories, protein and steps; no training plan means no target', () => {
    const r = todayRings({
      workouts: 1,
      trainingDays: 0,
      kcal: 640,
      kcalTarget: 1900,
      protein: 40,
      proteinTarget: null,
      steps: null,
    })
    expect(r.map((x) => x.key)).toEqual(['train', 'kcal', 'protein', 'steps'])
    expect(r[0].target).toBeNull()
    expect(r[3]).toEqual({ key: 'steps', value: 0, target: 8000 })
  })
  it('adds a water ring when there is a water goal', () => {
    const base = {
      workouts: 0,
      trainingDays: 3,
      kcal: 0,
      kcalTarget: null,
      protein: 0,
      proteinTarget: null,
      steps: 0,
    }
    expect(todayRings({ ...base, water: null, waterTarget: 2800 }).at(-1)).toEqual({
      key: 'water',
      value: 0,
      target: 2800,
    })
    expect(todayRings(base).map((x) => x.key)).not.toContain('water')
  })
})

describe('trainingWeek', () => {
  it('marks Prague calendar days, Monday first', () => {
    // Wednesday 25 Nov 2026; a workout at 23:30 UTC on Monday is already Tuesday in Prague
    const w = trainingWeek(
      ['2026-11-23T23:30:00Z', '2026-11-25T07:00:00Z', '2026-11-20T10:00:00Z'],
      '2026-11-25',
    )
    expect(w.map((d) => d.day)).toEqual([
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
    ])
    expect(w.map((d) => d.trained)).toEqual([false, true, true, false, false, false, false])
    expect(w.findIndex((d) => d.today)).toBe(2)
    expect(w.filter((d) => d.future)).toHaveLength(4)
  })
})

describe('trainingStreak', () => {
  it('counts consecutive days back from today, and today without a workout yet does not break it', () => {
    const s = ['2026-11-24T08:00:00Z', '2026-11-23T08:00:00Z', '2026-11-21T08:00:00Z']
    expect(trainingStreak(s, '2026-11-25')).toBe(2)
    expect(trainingStreak([...s, '2026-11-25T06:00:00Z'], '2026-11-25')).toBe(3)
    expect(trainingStreak(s, '2026-11-27')).toBe(0)
  })
})
