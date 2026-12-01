import { dayBefore, pragueDay, pragueMonday } from '@/lib/dates'

/** One daily goal drawn as a progress ring on Today. */
export interface Ring {
  key: 'train' | 'kcal' | 'protein' | 'steps' | 'water'
  value: number
  /** null: no target known yet (profile incomplete) — the ring stays empty and says so */
  target: number | null
}

/** Share of the target reached, 0–1 (over-target counts as full; no target counts as empty). */
export const ringFraction = ({ value, target }: Pick<Ring, 'value' | 'target'>) =>
  target && target > 0 && value > 0 ? Math.min(1, value / target) : 0

/** Daily steps goal used when the person has not set one (a common, attainable everyday target). */
export const STEPS_GOAL = 8000

/** The rings shown on Today: this week's workouts, today's calories, protein, steps and water. */
export function todayRings(d: {
  workouts: number
  trainingDays: number
  kcal: number
  kcalTarget: number | null
  protein: number
  proteinTarget: number | null
  steps: number | null
  /** ml drunk today and the daily goal; without a goal the water ring is left out */
  water?: number | null
  waterTarget?: number | null
}): Ring[] {
  const rings: Ring[] = [
    { key: 'train', value: d.workouts, target: d.trainingDays > 0 ? d.trainingDays : null },
    { key: 'kcal', value: d.kcal, target: d.kcalTarget },
    { key: 'protein', value: d.protein, target: d.proteinTarget },
    { key: 'steps', value: d.steps ?? 0, target: STEPS_GOAL },
  ]
  if (d.waterTarget) rings.push({ key: 'water', value: d.water ?? 0, target: d.waterTarget })
  return rings
}

export interface WeekDay {
  day: string // YYYY-MM-DD (Prague)
  trained: boolean
  today: boolean
  future: boolean
}

/** Monday–Sunday of the Prague week containing `today`, with the days that have a workout. */
export function trainingWeek(startedAt: string[], today: string): WeekDay[] {
  const monday = pragueMonday(today)
  // workouts are stored as instants; the calendar day that counts is the one in Prague
  const trained = new Set(startedAt.map((s) => pragueDay(new Date(s))))
  return Array.from({ length: 7 }, (_, i) => {
    const day = dayBefore(monday, -i)
    return { day, trained: trained.has(day), today: day === today, future: day > today }
  })
}

/** Consecutive days with a workout, counting back from today (today without one yet doesn't break it). */
export function trainingStreak(startedAt: string[], today: string): number {
  const trained = new Set(startedAt.map((s) => pragueDay(new Date(s))))
  let day = trained.has(today) ? today : dayBefore(today, 1)
  let n = 0
  while (trained.has(day)) {
    n++
    day = dayBefore(day, 1)
  }
  return n
}
