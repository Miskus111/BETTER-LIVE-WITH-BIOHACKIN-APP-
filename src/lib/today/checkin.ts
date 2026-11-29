import { parseNumberField, type FieldLimit } from '@/lib/number-field'

/** Allowed ranges for the daily check-in; the server schema and the form both read them. */
export const CHECKIN_LIMITS = {
  sleep_hours: { min: 0, max: 16, int: false },
  sleep_quality: { min: 1, max: 5, int: true },
  steps: { min: 0, max: 150000, int: true },
  water_ml: { min: 0, max: 15000, int: true },
  hrv_ms: { min: 5, max: 300, int: true },
  resting_hr: { min: 25, max: 150, int: true },
  stress: { min: 1, max: 5, int: true },
} as const satisfies Record<string, FieldLimit>

export type CheckInField = keyof typeof CHECKIN_LIMITS

export function parseCheckInField(k: CheckInField, raw: string): number | null | undefined {
  return parseNumberField(raw, CHECKIN_LIMITS[k])
}
