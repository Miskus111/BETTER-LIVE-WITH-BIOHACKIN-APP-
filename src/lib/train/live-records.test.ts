import { describe, expect, it } from 'vitest'
import { recordSetIds, recordsBySlug } from './live-records'
import type { SessionSet } from './session-store'

const set = (
  id: string,
  weightKg: number,
  reps: number,
  done = true,
  type: SessionSet['type'] = 'normal',
): SessionSet => ({
  id,
  type,
  weightKg,
  reps,
  rpe: null,
  done,
})
const best = recordsBySlug([
  { kind: 'max_weight', value: '100', exercises: { slug: 'bench' } },
  { kind: 'e1rm', value: 110, exercises: { slug: 'bench' } },
  { kind: 'max_reps', value: 12, exercises: { slug: 'bench' } },
])

describe('recordSetIds', () => {
  it('flags a heavier set, and a second one that beats it again the same day', () => {
    const sets = [set('a', 90, 5), set('b', 102.5, 1), set('c', 105, 1), set('d', 105, 1)]
    expect([...recordSetIds(best.bench, 'bench', sets)]).toEqual(['b', 'c'])
  })
  it('ignores warm-ups, unfinished sets and "more reps with less weight"', () => {
    const sets = [set('w', 120, 1, true, 'warmup'), set('u', 120, 1, false), set('r', 60, 15)]
    expect(recordSetIds(best.bench, 'bench', sets).size).toBe(0)
  })
  it('flags nothing without known history (offline or first time)', () => {
    expect(recordSetIds(undefined, 'bench', [set('a', 200, 1)]).size).toBe(0)
  })
})
