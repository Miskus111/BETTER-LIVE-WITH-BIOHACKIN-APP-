import { isWorkingSet, volume, type LoggedSet, type SetType } from './strength'

export interface HistoryWorkout {
  id: string
  name: string
  started_at: string
  finished_at: string | null
}
export interface HistorySet {
  workout_id: string
  exercise_id: string
  reps: number | null
  weight_kg: number | string | null
  set_type: SetType
}
export interface HistoryRecord {
  exercise_id: string
  achieved_at: string
}

export interface WorkoutCard {
  id: string
  name: string
  startedAt: string
  minutes: number | null
  sets: number
  volumeKg: number
  /** exercise ids in the order first logged */
  exercises: string[]
  /** exercises whose current all-time record was set in this workout */
  records: number
}

/**
 * One card per workout: duration, working sets, volume, exercises and the records it still holds.
 * A record row stores the finishing time of the workout that set it, so matching that time finds the workout.
 */
export function workoutCards(
  workouts: HistoryWorkout[],
  sets: HistorySet[],
  records: HistoryRecord[],
): WorkoutCard[] {
  const byWorkout = new Map<string, HistorySet[]>()
  for (const s of sets) byWorkout.set(s.workout_id, [...(byWorkout.get(s.workout_id) ?? []), s])
  const recordTimes = new Map<number, Set<string>>()
  for (const r of records) {
    const at = Date.parse(r.achieved_at)
    recordTimes.set(at, (recordTimes.get(at) ?? new Set()).add(r.exercise_id))
  }
  return workouts.map((w) => {
    const own = byWorkout.get(w.id) ?? []
    const logged: LoggedSet[] = own.map((s) => ({
      exercise: s.exercise_id,
      reps: s.reps ?? 0,
      weightKg: Number(s.weight_kg ?? 0),
      type: s.set_type,
      completed: true,
    }))
    const finished = w.finished_at ? Date.parse(w.finished_at) : null
    return {
      id: w.id,
      name: w.name,
      startedAt: w.started_at,
      minutes:
        finished === null ? null : Math.max(0, Math.round((finished - Date.parse(w.started_at)) / 60000)),
      sets: logged.filter(isWorkingSet).length,
      volumeKg: volume(logged),
      exercises: [...new Set(own.map((s) => s.exercise_id))],
      records: finished === null ? 0 : (recordTimes.get(finished)?.size ?? 0),
    }
  })
}
