import { describe, expect, it } from 'vitest'
import { parseReps, parseRpe, parseWeight } from './set-input'

describe('workout logger input', () => {
  it('reads a decimal comma or point; an unfinished "22," is 22 for now', () => {
    expect(parseWeight('22,5', false)).toBe(22.5)
    expect(parseWeight('22.5', false)).toBe(22.5)
    expect(parseWeight('22,', false)).toBe(22)
    expect(parseWeight('', false)).toBeNull()
  })
  it('never stores what the database would refuse (so a workout always syncs)', () => {
    for (const bad of ['-20', 'abc', '1e3', '22,5,1', '10000'])
      expect(parseWeight(bad, false), bad).toBeUndefined()
    for (const bad of ['-5', '8,5', '1001', 'x']) expect(parseReps(bad), bad).toBeUndefined()
    for (const bad of ['0', '11', 'x', '-1']) expect(parseRpe(bad), bad).toBeUndefined()
  })
  it('converts pounds to kg and keeps whole reps and RPE to one decimal', () => {
    expect(parseWeight('100', true)).toBeCloseTo(45.36, 2)
    expect(parseReps('12')).toBe(12)
    expect(parseRpe('8,5')).toBe(8.5)
    expect(parseRpe('10')).toBe(10)
  })
})
