import { describe, expect, it } from 'vitest'
import { validDose } from './dose'

describe('supplement dose typed by the user', () => {
  it('reads a decimal comma or point', () => {
    expect(validDose('2,5')).toBe(2.5)
    expect(validDose(' 1000 ')).toBe(1000)
  })
  it('rejects empty, zero, negative, text and absurd amounts (the usual dose is used instead)', () => {
    for (const bad of ['', '0', '-5', 'abc', '1e9', '2,5,1']) expect(validDose(bad), bad).toBeNull()
  })
})
