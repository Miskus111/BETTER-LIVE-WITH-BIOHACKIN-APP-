/** Largest single diary entry; more is almost surely a typo (an extra zero), and the column holds one decimal. */
export const MAX_GRAMS = 5000

/** Typed portion in grams: '' → null (use the default portion), valid → grams, anything else → undefined. */
export function parseGrams(raw: string): number | null | undefined {
  const s = raw.trim().replace(/\s+/g, '').replace(',', '.')
  if (s === '') return null
  if (!/^\d+(\.\d+)?$/.test(s)) return undefined
  const g = Math.round(Number(s) * 10) / 10
  return g > 0 && g <= MAX_GRAMS ? g : undefined
}
