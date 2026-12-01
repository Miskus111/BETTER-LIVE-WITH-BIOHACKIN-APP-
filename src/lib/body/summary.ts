import { trendChange, weeklyRate, withTrend, type WeighIn } from './weight'

export interface BodySummary {
  /** 7-day trend weight at the latest weigh-in */
  current: number | null
  lastDate: string | null
  change30: number | null
  perWeek: number | null
  /** trend values of the last `sparkDays` days, oldest first (empty with fewer than two points) */
  spark: number[]
  photos: number
  lastPhoto: string | null
}

/** Numbers for the Body tab header: weight trend and the photo journal at a glance. */
export function bodySummary(
  weighIns: WeighIn[],
  photoDates: string[],
  today: string,
  sparkDays = 30,
): BodySummary {
  const pts = withTrend(weighIns)
  const last = pts[pts.length - 1]
  const from = new Date(Date.parse(`${today}T00:00:00Z`) - sparkDays * 864e5).toISOString().slice(0, 10)
  const spark = pts.filter((p) => p.date >= from).map((p) => p.trend)
  return {
    current: last?.trend ?? null,
    lastDate: last?.date ?? null,
    change30: trendChange(pts, 30),
    perWeek: weeklyRate(pts, 28),
    spark: spark.length > 1 ? spark : [],
    photos: photoDates.length,
    lastPhoto: photoDates.length ? [...photoDates].sort().at(-1)! : null,
  }
}

/** SVG polyline points for a sparkline `w`×`h` px; a flat series sits in the middle. */
export function sparkPoints(values: number[], w: number, h: number, pad = 3): string {
  if (values.length < 2) return ''
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const span = hi - lo
  return values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w
      const y = span === 0 ? h / 2 : pad + (1 - (v - lo) / span) * (h - 2 * pad)
      return `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`
    })
    .join(' ')
}
