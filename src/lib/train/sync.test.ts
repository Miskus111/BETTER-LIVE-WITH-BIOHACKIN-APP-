import { describe, expect, it, vi } from 'vitest'
import type { QueuedWorkout } from './session-store'

vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({}) }))
const { syncWorkout } = await import('./sync')

const workout: QueuedWorkout = {
  id: 'w1',
  name: 'Push',
  startedAt: '2026-11-29T08:00:00Z',
  finishedAt: '2026-11-29T09:00:00Z',
  notes: '',
  synced: false,
  exercises: [
    {
      id: 'e1',
      slug: 'bench-press',
      superset: null,
      notes: '',
      sets: [{ id: 's1', type: 'normal', weightKg: 60, reps: 5, rpe: null, done: true }],
    },
  ],
}

/** A fake PostgREST; `prRead` decides what reading the old personal records returns. */
function fakeDb(prRead: { data: unknown; error: unknown }) {
  const prWrites: unknown[] = []
  const db = {
    from: (t: string) => ({
      select: () => ({
        is: async () => ({ data: [{ id: 'ex1', slug: 'bench-press' }], error: null }),
        eq: async () => (t === 'personal_records' ? prRead : { data: [], error: null }),
      }),
      upsert: (rows: unknown) => {
        if (t === 'personal_records') prWrites.push(rows)
        const res = { data: { id: 'wo1' }, error: null }
        return { select: () => ({ single: async () => res }), then: (ok: (v: unknown) => void) => ok(res) }
      },
    }),
  }
  return { db, prWrites }
}

describe('syncWorkout personal records', () => {
  it('never overwrites a record it could not read (a lower value would replace a real record)', async () => {
    const { db, prWrites } = fakeDb({ data: null, error: { message: 'timeout' } })
    await expect(syncWorkout(workout, db)).rejects.toMatchObject({ message: 'timeout' })
    expect(prWrites).toEqual([])
  })

  it('writes only real improvements', async () => {
    // old best: 100 kg, 3 reps — today's 60 kg × 5 beats only the rep record
    const { db, prWrites } = fakeDb({
      data: [
        { kind: 'max_weight', value: 100 },
        { kind: 'e1rm', value: 110 },
        { kind: 'max_reps', value: 3 },
        { kind: 'max_volume', value: 300 },
      ],
      error: null,
    })
    await syncWorkout(workout, db)
    expect((prWrites[0] as { kind: string }[]).map((r) => r.kind)).toEqual(['max_reps'])
  })
})
