import { toKg } from './strength'

/**
 * What the workout logger accepts while someone types. Each parser returns a number to store, `null` for an empty
 * field, or `undefined` for text that is not (yet) a valid value — the field keeps showing what was typed and the
 * stored value stays as it was. Limits match the database (workout_sets), so a finished workout always syncs.
 */
const toNumber = (text: string) => {
  const t = text.trim().replace(',', '.')
  if (t === '') return null
  // "22." while typing "22.5" is fine; anything else that is not a plain number is not
  return /^\d+(\.\d*)?$|^\.\d+$/.test(t) ? Number(t) : undefined
}

/** Weight in kg (from kg or lb as shown), 0–9 999.99 — the column is numeric(6,2), weight_kg >= 0. */
export function parseWeight(text: string, lb: boolean): number | null | undefined {
  const n = toNumber(text)
  if (n === null || n === undefined) return n
  const kg = lb ? toKg(n) : Math.round(n * 100) / 100
  return kg <= 9999.99 ? kg : undefined
}

/** Whole repetitions, 0–1 000 (smallint, reps between 0 and 1000). */
export function parseReps(text: string): number | null | undefined {
  const t = text.trim()
  if (t === '') return null
  if (!/^\d+$/.test(t)) return undefined
  const n = Number(t)
  return n <= 1000 ? n : undefined
}

/** RPE 1–10 with one decimal (numeric(3,1), rpe between 1 and 10). */
export function parseRpe(text: string): number | null | undefined {
  const n = toNumber(text)
  if (n === null || n === undefined) return n
  const r = Math.round(n * 10) / 10
  return r >= 1 && r <= 10 ? r : undefined
}
