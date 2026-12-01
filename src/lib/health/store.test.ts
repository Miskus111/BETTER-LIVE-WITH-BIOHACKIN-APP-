import { describe, expect, it } from 'vitest'
import { storeHealthDays, type HealthDb } from './store'

/** Records every call; `existing` is what the weigh-in lookup finds. */
function fakeDb(existing: { id: string }[] = []) {
  const calls: { table: string; op: string; args: unknown[] }[] = []
  const chain = (table: string): unknown => {
    const q: Record<string, unknown> = {}
    for (const op of ['select', 'eq', 'not', 'order', 'limit', 'upsert', 'update', 'insert']) {
      q[op] = (...args: unknown[]) => {
        calls.push({ table, op, args })
        return q
      }
    }
    q.then = (res: (v: unknown) => void) => res({ error: null, data: existing })
    return q
  }
  return { db: { from: (t: string) => chain(t) } as HealthDb, calls }
}

const USER = 'u1'

describe('storeHealthDays', () => {
  it('upserts only the given recovery fields, sleep for the night before, and adds a weigh-in', async () => {
    const { db, calls } = fakeDb([])
    const sum = await storeHealthDays(db, USER, [
      { date: '2026-12-01', steps: 8000, sleep_min: 420, weight_kg: 80 },
    ])
    expect(sum).toEqual({ days: 1, recovery: 1, sleep: 1, weight: 1 })
    const up = calls.filter((c) => c.op === 'upsert')
    expect(up[0].table).toBe('recovery_logs')
    expect(up[0].args[0]).toEqual({ user_id: USER, logged_on: '2026-12-01', source: 'health', steps: 8000 })
    expect(up[1].table).toBe('sleep_logs')
    expect(up[1].args[0]).toMatchObject({ night_of: '2026-11-30', duration_min: 420 })
    expect(calls.find((c) => c.op === 'insert')).toMatchObject({
      table: 'body_measurements',
      args: [{ user_id: USER, measured_at: '2026-12-01', weight_kg: 80 }],
    })
  })
  it("replaces that day's weigh-in instead of adding a second one", async () => {
    const { db, calls } = fakeDb([{ id: 'm1' }])
    await storeHealthDays(db, USER, [{ date: '2026-12-01', weight_kg: 79.5 }])
    expect(calls.find((c) => c.op === 'insert')).toBeUndefined()
    expect(calls.find((c) => c.op === 'update')).toMatchObject({ args: [{ weight_kg: 79.5 }] })
    expect(calls.filter((c) => c.table === 'recovery_logs')).toHaveLength(0)
  })
})
