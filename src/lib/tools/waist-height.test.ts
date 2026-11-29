import { describe, expect, it } from 'vitest'
import { waistCategory, waistLimit, waistToHeight } from './waist-height'

describe('waist-to-height ratio (NICE 2022)', () => {
  it('computes the ratio and refuses implausible input', () => {
    expect(waistToHeight(84, 175)).toBe(0.48)
    expect(waistToHeight(8, 175)).toBeNull()
    expect(waistToHeight(84, 17.5)).toBeNull()
  })
  it('uses the NICE bands, with 0.5 and 0.6 starting the higher band', () => {
    expect(waistCategory(0.38)).toBe('low')
    expect(waistCategory(0.49)).toBe('healthy')
    expect(waistCategory(0.5)).toBe('increased')
    expect(waistCategory(0.59)).toBe('increased')
    expect(waistCategory(0.6)).toBe('high')
  })
  it('gives the waist to stay under half the height', () => {
    expect(waistLimit(175)).toBe(87)
    expect(waistLimit(180)).toBe(89) // 90 would be exactly 0.5 — already the increased band
  })
})
