import type { FieldLimit } from '@/lib/number-field'

/** A lab value edited in the review table: '' or anything that is not a plain number → NaN (never 0). */
export function parseLabValue(raw: string): number {
  const s = raw.trim().replace(/\s+/g, '').replace(',', '.')
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN
}

/** InBody fields, the same ranges as the server schema. */
export const INBODY_LIMITS = {
  weight: { min: 0.1, max: 400, int: false },
  smm: { min: 0.1, max: 150, int: false },
  pbf: { min: 2, max: 75, int: false },
  vfl: { min: 0, max: 30, int: false },
} as const satisfies Record<string, FieldLimit>
