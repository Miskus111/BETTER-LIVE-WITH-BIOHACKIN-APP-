import { describe, expect, it } from 'vitest'
import type { QueuedWorkout } from './session-store'
import { lastFinished, workoutSummary } from './summary'

const set = (weightKg: number, reps: number, done = true, type: 'normal' | 'warmup' = 'normal') => ({
  id: `${weightKg}-${reps}-${type}`,
  type,
  weightKg,
  reps,
  rpe: null,
  done,
})
const w = (finishedAt: string): QueuedWorkout => ({
  id: finishedAt,
  name: 'Push',
  startedAt: '2026-11-30T17:00:00Z',
  finishedAt,
  notes: '',
  synced: true,
  exercises: [
    {
      id: 'a',
      slug: 'bench-press',
      superset: null,
      notes: '',
      sets: [set(40, 10, true, 'warmup'), set(80, 5), set(80, 5)],
    },
    { id: 'b', slug: 'dips', superset: null, notes: '', sets: [set(0, 12, false)] },
  ],
})

describe('workoutSummary', () => {
  it('counts minutes, exercises with a done set, done sets and working volume', () => {
    expect(workoutSummary(w('2026-11-30T17:52:20Z'))).toEqual({
      name: 'Push',
      minutes: 52,
      exercises: 1,
      sets: 3,
      volumeKg: 800,
    })
  })
})

describe('lastFinished', () => {
  it('picks the newest finished workout, or null for an empty queue', () => {
    const a = w('2026-11-29T18:00:00Z')
    const b = w('2026-11-30T18:00:00Z')
    expect(lastFinished([b, a])).toBe(b)
    expect(lastFinished([])).toBeNull()
  })
})
