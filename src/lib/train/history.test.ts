import { describe, expect, it } from 'vitest'
import { workoutCards } from './history'

describe('workoutCards', () => {
  const workouts = [
    { id: 'w2', name: 'Pull', started_at: '2026-11-30T17:00:00Z', finished_at: '2026-11-30T17:45:00Z' },
    { id: 'w1', name: 'Push', started_at: '2026-11-28T17:00:00Z', finished_at: null },
  ]
  const sets = [
    { workout_id: 'w2', exercise_id: 'row', reps: 10, weight_kg: '60', set_type: 'warmup' as const },
    { workout_id: 'w2', exercise_id: 'row', reps: 8, weight_kg: '80', set_type: 'normal' as const },
    { workout_id: 'w2', exercise_id: 'pullup', reps: 10, weight_kg: 0, set_type: 'normal' as const },
    { workout_id: 'w1', exercise_id: 'bench', reps: 5, weight_kg: 100, set_type: 'normal' as const },
  ]
  // the record time is stored with a different (but equal) timestamp format
  const records = [
    { exercise_id: 'row', achieved_at: '2026-11-30T17:45:00+00:00' },
    { exercise_id: 'row', achieved_at: '2026-11-30T17:45:00.000Z' },
    { exercise_id: 'bench', achieved_at: '2026-11-01T10:00:00Z' },
  ]
  it('sums working sets and volume, lists exercises once and counts records per exercise', () => {
    const [pull, push] = workoutCards(workouts, sets, records)
    expect(pull).toMatchObject({
      minutes: 45,
      sets: 2,
      volumeKg: 640,
      exercises: ['row', 'pullup'],
      records: 1,
    })
    expect(push).toMatchObject({ minutes: null, sets: 1, volumeKg: 500, exercises: ['bench'], records: 0 })
  })
  it('gives an empty card for a workout without sets', () => {
    expect(workoutCards([workouts[0]], [], [])[0]).toMatchObject({
      sets: 0,
      volumeKg: 0,
      exercises: [],
      records: 0,
    })
  })
})
