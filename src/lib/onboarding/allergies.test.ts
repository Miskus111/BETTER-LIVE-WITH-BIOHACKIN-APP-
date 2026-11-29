import { describe, expect, it } from 'vitest'
import { splitAllergies } from './allergies'
import { onboardingSchema } from './schema'

describe('splitAllergies', () => {
  it('gives the chips back as chips and every custom allergy back as text', () => {
    expect(splitAllergies(['lactose', 'kiwi', 'arašídové máslo'])).toEqual({
      known: ['lactose'],
      other: 'kiwi, arašídové máslo',
    })
    expect(splitAllergies(null)).toEqual({ known: [], other: '' })
  })
  it('a stored profile round-trips: saving it again keeps every allergy', () => {
    const stored = ['nuts', 'kiwi', 'arašídové máslo']
    const { known, other } = splitAllergies(stored)
    const allergies = onboardingSchema.shape.allergies.parse(known)
    const custom = onboardingSchema.shape.allergiesOther.parse(other)
    expect([...allergies, ...custom]).toEqual(stored)
  })
})
