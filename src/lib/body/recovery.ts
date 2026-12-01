export type RecoveryKey = 'sleep' | 'steps' | 'resting_hr' | 'hrv' | 'water'

export interface RecoveryMetric {
  key: RecoveryKey
  /** one value per day, oldest first, null where nothing was logged */
  values: (number | null)[]
  avg7: number | null
  avgPrev7: number | null
  latest: number | null
}

const DAY = 864e5
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10)
const avg = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x !== null)
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
}

/**
 * The last `days` days of the check-in / Health import: sleep in hours (a night counts for the morning after it),
 * steps, resting heart rate, HRV and water, with this week's and last week's averages.
 */
export function recoveryHistory(
  sleep: { night_of: string; duration_min: number | null }[],
  recovery: {
    logged_on: string
    steps: number | null
    resting_hr: number | null
    hrv_ms: number | null
    water_ml: number | null
  }[],
  today: string,
  days = 30,
): { days: string[]; metrics: RecoveryMetric[] } {
  const end = Date.parse(`${today}T00:00:00Z`)
  const dates = Array.from({ length: days }, (_, i) => day(end - (days - 1 - i) * DAY))
  const sleepBy = new Map(
    sleep.map((s) => [day(Date.parse(`${s.night_of}T00:00:00Z`) + DAY), s.duration_min]),
  )
  const recBy = new Map(recovery.map((r) => [r.logged_on, r]))
  const series: Record<RecoveryKey, (number | null)[]> = {
    sleep: dates.map((d) => {
      const m = sleepBy.get(d)
      return m ? Math.round((m / 60) * 10) / 10 : null
    }),
    steps: dates.map((d) => recBy.get(d)?.steps ?? null),
    resting_hr: dates.map((d) => recBy.get(d)?.resting_hr ?? null),
    hrv: dates.map((d) => recBy.get(d)?.hrv_ms ?? null),
    water: dates.map((d) => recBy.get(d)?.water_ml ?? null),
  }
  const metrics = (Object.keys(series) as RecoveryKey[]).map((key) => {
    const v = series[key]
    const latest = [...v].reverse().find((x) => x !== null) ?? null
    return { key, values: v, avg7: avg(v.slice(-7)), avgPrev7: avg(v.slice(-14, -7)), latest }
  })
  return { days: dates, metrics }
}
