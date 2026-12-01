import { CHECKIN_LIMITS } from './checkin'

/** Daily water goal when body weight is unknown (ml). */
export const WATER_DEFAULT = 2500

/**
 * Daily drinking goal: about 35 ml per kg of body weight (a common rule of thumb for total fluid from drinks),
 * rounded to 100 ml and kept between 1.5 and 4 litres. Food, heat and exercise change real needs.
 */
export function waterGoal(weightKg: number | null | undefined): number {
  if (!weightKg || weightKg <= 0) return WATER_DEFAULT
  return Math.min(4000, Math.max(1500, Math.round((weightKg * 35) / 100) * 100))
}

/** Today's water after adding `delta` ml (negative takes back), within the check-in's allowed range. */
export function addWaterMl(current: number | null, delta: number): number {
  const l = CHECKIN_LIMITS.water_ml
  return Math.min(l.max, Math.max(0, (current ?? 0) + delta))
}

/** The amounts the water card offers. */
export const WATER_STEPS = [250, 500] as const
