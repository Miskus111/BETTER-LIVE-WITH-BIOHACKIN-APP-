/**
 * Waist-to-height ratio (NICE NG246, 2025, recommendations 1.9.14–1.9.15 from 2022): for adults with a BMI under 35
 * — both sexes, all ethnicities, including high muscle mass — keep the waist under half the height.
 * 0.4–0.49 no increased risk · 0.5–0.59 increased · 0.6 and over high (central adiposity, cardiometabolic risk).
 * Under 0.4 NICE gives no category; it can mean a low body weight, so we say so instead of "great".
 */
export type WaistCategory = 'low' | 'healthy' | 'increased' | 'high'

export function waistToHeight(waistCm: number, heightCm: number): number | null {
  if (!(waistCm >= 40 && waistCm <= 200 && heightCm >= 120 && heightCm <= 230)) return null
  return Math.round((waistCm / heightCm) * 100) / 100
}

export function waistCategory(ratio: number): WaistCategory {
  if (ratio < 0.4) return 'low'
  if (ratio < 0.5) return 'healthy'
  if (ratio < 0.6) return 'increased'
  return 'high'
}

/** The waist that keeps the ratio under 0.5 for this height (whole cm, rounded down). */
export const waistLimit = (heightCm: number) => Math.floor(heightCm * 0.5 - 0.01)
