import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeHealthToken } from '@/lib/health/token'

vi.mock('server-only', () => ({}))

const USER = '0b3f6a2e-1c4d-4e5f-8a9b-0c1d2e3f4a5b'
const KEY = 'test-secret'
const eqs: { table: string; col: string; val: unknown }[] = []
const DATA: Record<string, unknown> = {
  workouts: [{ name: 'Push', started_at: '2026-11-30T17:00:00Z', finished_at: '2026-11-30T17:45:00Z' }],
  sport_sessions: [],
  food_logs: [{ kcal: 500, protein_g: 40, carbs_g: 50, fat_g: 15, fiber_g: 8 }],
}

function chain(table: string) {
  const q: Record<string, unknown> = {}
  const self = () => q
  Object.assign(q, {
    select: self,
    gte: self,
    lt: self,
    order: self,
    limit: self,
    eq: (col: string, val: unknown) => {
      eqs.push({ table, col, val })
      return q
    },
    maybeSingle: async () => ({
      data:
        table === 'current_consents'
          ? { granted: true }
          : table === 'recovery_logs'
            ? { water_ml: 1500 }
            : null,
      error: null,
    }),
    then: (ok: (v: unknown) => void) => ok({ error: null, data: DATA[table] ?? [] }),
  })
  return q
}
vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: () => ({
    from: chain,
    auth: {
      admin: {
        getUserById: async (id: string) => ({
          data: { user: { id, app_metadata: { health_token_v: 1 } } },
          error: null,
        }),
      },
    },
  }),
}))
vi.mock('@/lib/supabase/env', () => ({ isSupabaseConfigured: () => true }))

const { GET } = await import('./route')
const call = (q: string, token?: string) =>
  GET(
    new Request(`https://app.test/api/health/export${q}`, {
      headers: token ? { authorization: `Bearer ${token}` } : {},
    }),
  )

beforeEach(() => {
  process.env.HEALTH_IMPORT_SECRET = KEY
  eqs.length = 0
})

describe('GET /api/health/export', () => {
  it("returns the day's workouts, food and water, every query limited to the token's user", async () => {
    const res = await call('?date=2026-11-30', makeHealthToken(KEY, USER, 1))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({
      ok: true,
      date: '2026-11-30',
      workouts: [{ name: 'Push', minutes: 45 }],
      nutrition: { kcal: 500, protein_g: 40 },
      water_ml: 1500,
    })
    for (const t of ['workouts', 'sport_sessions', 'food_logs', 'recovery_logs'])
      expect(eqs).toContainEqual({ table: t, col: 'user_id', val: USER })
  })
  it('refuses a missing token, a bad date and a future date', async () => {
    expect((await call('')).status).toBe(401)
    const token = makeHealthToken(KEY, USER, 1)
    expect((await call('?date=yesterday', token)).status).toBe(400)
    expect((await call('?date=2999-01-01', token)).status).toBe(400)
  })
})
