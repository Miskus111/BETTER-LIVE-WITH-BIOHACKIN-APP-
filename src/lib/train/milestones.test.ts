import { describe, expect, it } from 'vitest'
import { milestones } from './milestones'

describe('milestones', () => {
  it('names the badge reached and the next one per kind', () => {
    const [w, r, b] = milestones({ workouts: 12, records: 0, weighIns: 400 })
    expect(w).toEqual({ kind: 'workouts', value: 12, earned: 10, next: 25 })
    expect(r).toEqual({ kind: 'records', value: 0, earned: null, next: 1 })
    expect(b).toEqual({ kind: 'weighIns', value: 400, earned: 365, next: null })
  })
  it('counts a threshold as reached exactly at it', () => {
    expect(milestones({ workouts: 5, records: 1, weighIns: 0 })[0]).toMatchObject({ earned: 5, next: 10 })
  })
})
