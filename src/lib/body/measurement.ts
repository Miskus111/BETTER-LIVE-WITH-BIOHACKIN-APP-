import type { FieldLimit } from '@/lib/number-field'

/** Plausible ranges for a weigh-in and body measurements; the server schema and the form both read them. */
export const MEASUREMENT_LIMITS = {
  weight_kg: { min: 25, max: 350, int: false },
  waist_cm: { min: 20, max: 250, int: false },
  hips_cm: { min: 20, max: 250, int: false },
  chest_cm: { min: 20, max: 250, int: false },
  arm_cm: { min: 10, max: 80, int: false },
  thigh_cm: { min: 20, max: 120, int: false },
} as const satisfies Record<string, FieldLimit>

export type MeasurementField = keyof typeof MEASUREMENT_LIMITS
