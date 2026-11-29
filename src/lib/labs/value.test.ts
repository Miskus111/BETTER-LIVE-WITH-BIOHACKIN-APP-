import { describe, expect, it } from 'vitest'
import { parseLabValue } from './value'

describe('parseLabValue', () => {
  it('reads a decimal comma, spaces and negative values', () => {
    expect(parseLabValue(' 5,6 ')).toBe(5.6)
    expect(parseLabValue('1 250')).toBe(1250)
    expect(parseLabValue('-2,1')).toBe(-2.1)
  })
  it('an emptied or mistyped field is not a number, never 0', () => {
    for (const v of ['', '  ', '5.6.1', 'abc', '5,6 mmol']) expect(parseLabValue(v)).toBeNaN()
  })
})
