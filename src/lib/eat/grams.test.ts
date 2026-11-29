import { describe, expect, it } from 'vitest'
import { parseGrams } from './grams'

describe('parseGrams', () => {
  it('reads empty as "use the default portion"', () => expect(parseGrams('  ')).toBeNull())
  it('accepts a decimal comma and rounds to the stored one decimal', () => {
    expect(parseGrams('12,5')).toBe(12.5)
    expect(parseGrams('1 200')).toBe(1200)
    expect(parseGrams('33.33')).toBe(33.3)
  })
  it('rejects text, zero, amounts that round to zero and typos with extra zeros', () => {
    for (const v of ['abc', '0', '0.04', '-50', '50000', '1e3']) expect(parseGrams(v)).toBeUndefined()
  })
})
