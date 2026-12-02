/**
 * A simple, explainable readiness score (0–100) for today from last night's sleep and this morning's resting
 * heart rate and HRV, each compared with the person's own average of the previous 14 days. Not a diagnosis:
 * it says whether today looks like a hard-training day or an easier one, and why.
 */
export type ReadinessFactor = 'sleep' | 'restingHr' | 'hrv'
export interface Readiness {
  score: number
  level: 'high' | 'medium' | 'low'
  /** what moved the score, signed points, largest effect first */
  factors: { key: ReadinessFactor; points: number; today: number; baseline: number | null }[]
}

const DAY = 864e5
const back = (day: string, n: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) - n * DAY).toISOString().slice(0, 10)
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export function readiness(
  sleep: { night_of: string; duration_min: number | null }[],
  recovery: { logged_on: string; resting_hr: number | null; hrv_ms?: number | null }[],
  today: string,
): Readiness | null {
  const lastNight = back(today, 1)
  const window = (d: string, from: number, to: number) => d >= back(today, to) && d <= back(today, from)
  const factors: Readiness['factors'] = []

  // sleep: ~7.5 h is neutral; each hour short costs 8 points (to −24), over 7.5 h adds up to +6
  const sl = sleep.find((s) => s.night_of === lastNight)?.duration_min
  if (sl) {
    const h = sl / 60
    const base = mean(
      sleep.filter((s) => s.duration_min && window(s.night_of, 2, 15)).map((s) => s.duration_min! / 60),
    )
    factors.push({
      key: 'sleep',
      points: Math.round(clamp((h - 7.5) * 8, -24, 6)),
      today: Math.round(h * 10) / 10,
      baseline: base === null ? null : Math.round(base * 10) / 10,
    })
  }

  const todayRec = recovery.find((r) => r.logged_on === today)
  const past = recovery.filter((r) => window(r.logged_on, 1, 14))

  // resting HR: each beat above the 14-day average costs 3 points, below adds 2 (needs ≥ 4 days of history)
  const rhrPast = past.map((r) => r.resting_hr).filter((v): v is number => v !== null && v !== undefined)
  if (todayRec?.resting_hr && rhrPast.length >= 4) {
    const base = mean(rhrPast)!
    const d = todayRec.resting_hr - base
    factors.push({
      key: 'restingHr',
      points: Math.round(clamp(d > 0 ? -3 * d : -2 * d, -24, 8)),
      today: todayRec.resting_hr,
      baseline: Math.round(base),
    })
  }

  // HRV: each 1 % under the 14-day average costs 0.6 points, above adds 0.3 (needs ≥ 4 days of history)
  const hrvPast = past.map((r) => r.hrv_ms).filter((v): v is number => v !== null && v !== undefined)
  if (todayRec?.hrv_ms && hrvPast.length >= 4) {
    const base = mean(hrvPast)!
    const pct = ((todayRec.hrv_ms - base) / base) * 100
    factors.push({
      key: 'hrv',
      points: Math.round(clamp(pct < 0 ? 0.6 * pct : 0.3 * pct, -24, 8)),
      today: todayRec.hrv_ms,
      baseline: Math.round(base),
    })
  }

  // one signal alone says too little
  if (factors.length < 2) return null
  const score = Math.round(clamp(80 + factors.reduce((s, f) => s + f.points, 0), 0, 100))
  return {
    score,
    level: score >= 75 ? 'high' : score >= 50 ? 'medium' : 'low',
    factors: factors.sort((a, b) => Math.abs(b.points) - Math.abs(a.points)),
  }
}
