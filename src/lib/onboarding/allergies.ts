import { ALLERGIES } from './options'

type Allergy = (typeof ALLERGIES)[number]

/**
 * The stored list mixes the chips and the free-text "other" allergies. Splitting it back by the chip list keeps
 * custom ones when the profile is edited: splitting by "contains a space" dropped "arašídové máslo" (deleted on
 * the next save) and put "kiwi" among the chips (which the form then refused to save).
 */
export function splitAllergies(stored: readonly string[] | null | undefined): {
  known: Allergy[]
  other: string
} {
  const all = stored ?? []
  const isKnown = (a: string): a is Allergy => (ALLERGIES as readonly string[]).includes(a)
  return { known: all.filter(isKnown), other: all.filter((a) => !isKnown(a)).join(', ') }
}
