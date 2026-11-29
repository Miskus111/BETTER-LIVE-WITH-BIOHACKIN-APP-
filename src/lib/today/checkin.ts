/** Allowed ranges for the daily check-in; the server schema and the form both read them. */
export const CHECKIN_LIMITS = {
  sleep_hours: { min: 0, max: 16, int: false },
  sleep_quality: { min: 1, max: 5, int: true },
  steps: { min: 0, max: 150000, int: true },
  water_ml: { min: 0, max: 15000, int: true },
  hrv_ms: { min: 5, max: 300, int: true },
  resting_hr: { min: 25, max: 150, int: true },
  stress: { min: 1, max: 5, int: true },
} as const

export type CheckInField = keyof typeof CHECKIN_LIMITS

/**
 * One typed field: '' → null (a deliberate clear), a valid number → that number, anything else → undefined.
 * Accepts a decimal comma and spaces as thousands separators ("12 500" steps).
 */
export function parseCheckInField(k: CheckInField, raw: string): number | null | undefined {
  const s = raw.trim().replace(/\s+/g, '').replace(',', '.')
  if (s === '') return null
  if (!/^\d+(\.\d+)?$/.test(s)) return undefined
  const v = Number(s)
  const l = CHECKIN_LIMITS[k]
  if (v < l.min || v > l.max || (l.int && !Number.isInteger(v))) return undefined
  return v
}
