import { describe, expect, it } from 'vitest'
import { parseCheckInField } from './checkin'

describe('parseCheckInField', () => {
  it('reads empty as a clear and accepts a decimal comma', () => {
    expect(parseCheckInField('sleep_hours', ' ')).toBeNull()
    expect(parseCheckInField('sleep_hours', '7,5')).toBe(7.5)
  })
  it('accepts spaces as thousands separators', () => {
    expect(parseCheckInField('steps', '12 500')).toBe(12500)
  })
  it('rejects text, out-of-range and fractional values', () => {
    expect(parseCheckInField('steps', 'abc')).toBeUndefined()
    expect(parseCheckInField('stress', '6')).toBeUndefined()
    expect(parseCheckInField('resting_hr', '-60')).toBeUndefined()
    expect(parseCheckInField('sleep_quality', '3.5')).toBeUndefined()
    expect(parseCheckInField('sleep_hours', '17')).toBeUndefined()
  })
})
