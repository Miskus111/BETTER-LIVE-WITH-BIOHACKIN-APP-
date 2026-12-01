import type { QueuedWorkout } from './session-store'
import { volume, type LoggedSet } from './strength'

export interface WorkoutSummary {
  name: string
  minutes: number
  /** exercises with at least one finished set */
  exercises: number
  sets: number
  /** kg × reps of finished working sets (warm-ups left out) */
  volumeKg: number
}

/** What the finished-workout card shows. */
export function workoutSummary(w: QueuedWorkout): WorkoutSummary {
  const logged: LoggedSet[] = w.exercises.flatMap((e) =>
    e.sets.map((x) => ({
      exercise: e.slug,
      weightKg: x.weightKg ?? 0,
      reps: x.reps ?? 0,
      type: x.type,
      completed: x.done,
    })),
  )
  return {
    name: w.name,
    minutes: Math.max(0, Math.round((Date.parse(w.finishedAt) - Date.parse(w.startedAt)) / 60000)),
    exercises: w.exercises.filter((e) => e.sets.some((x) => x.done)).length,
    sets: logged.filter((x) => x.completed).length,
    volumeKg: volume(logged),
  }
}

/** The workout finished last (the queue keeps synced ones for a while, oldest first). */
export function lastFinished(queue: QueuedWorkout[]): QueuedWorkout | null {
  return queue.reduce<QueuedWorkout | null>((a, w) => (!a || w.finishedAt > a.finishedAt ? w : a), null)
}
