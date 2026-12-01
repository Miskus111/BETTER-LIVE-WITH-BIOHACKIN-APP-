import { trendChange, withTrend, type WeighIn } from '@/lib/body/weight'
import { recoveryHistory, type RecoveryMetric } from '@/lib/body/recovery'

export interface ReportLab {
  marker: string
  value: number
  unit: string
  flag: 'low' | 'high' | 'critical'
  takenOn: string | null
}

export interface HealthReport {
  from: string
  to: string
  weight: { current: number | null; change30: number | null; weighIns: number }
  recovery: RecoveryMetric[]
  training: { workouts: number; minutes: number; sports: number }
  /** the latest confirmed value per marker, only those out of range */
  labs: ReportLab[]
  supplements: string[]
}

/** A 30-day summary for a doctor or coach, from rows the page has read. */
export function buildReport(d: {
  today: string
  weighIns: WeighIn[]
  sleep: { night_of: string; duration_min: number | null }[]
  recovery: {
    logged_on: string
    steps: number | null
    resting_hr: number | null
    hrv_ms: number | null
    water_ml: number | null
  }[]
  workouts: { started_at: string; finished_at: string | null }[]
  sports: { duration_min: number | null }[]
  /** newest first */
  labs: {
    marker: string
    value: number | string
    unit: string
    flag: string | null
    taken_on: string | null
  }[]
  supplements: string[]
}): HealthReport {
  const pts = withTrend(d.weighIns)
  const from = new Date(Date.parse(`${d.today}T00:00:00Z`) - 29 * 864e5).toISOString().slice(0, 10)
  const seen = new Set<string>()
  const labs: ReportLab[] = []
  for (const l of d.labs) {
    if (seen.has(l.marker)) continue
    seen.add(l.marker)
    if (l.flag === 'low' || l.flag === 'high' || l.flag === 'critical')
      labs.push({ marker: l.marker, value: Number(l.value), unit: l.unit, flag: l.flag, takenOn: l.taken_on })
  }
  const minutes = d.workouts.reduce(
    (m, w) =>
      m +
      (w.finished_at
        ? Math.max(0, Math.round((Date.parse(w.finished_at) - Date.parse(w.started_at)) / 60000))
        : 0),
    0,
  )
  return {
    from,
    to: d.today,
    weight: {
      current: pts.at(-1)?.trend ?? null,
      change30: trendChange(pts, 30),
      weighIns: pts.filter((p) => p.date >= from).length,
    },
    recovery: recoveryHistory(d.sleep, d.recovery, d.today).metrics,
    training: {
      workouts: d.workouts.length,
      minutes: minutes + d.sports.reduce((m, s) => m + (s.duration_min ?? 0), 0),
      sports: d.sports.length,
    },
    labs,
    supplements: [...new Set(d.supplements)].sort(),
  }
}
