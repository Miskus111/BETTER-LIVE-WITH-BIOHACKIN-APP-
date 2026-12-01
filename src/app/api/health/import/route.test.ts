import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeHealthToken } from '@/lib/health/token'

vi.mock('server-only', () => ({}))

const USER = '0b3f6a2e-1c4d-4e5f-8a9b-0c1d2e3f4a5b'
const KEY = 'test-secret'
const state = {
  version: 2 as number | null,
  consent: true,
  writes: [] as { table: string; op: string; row: unknown }[],
  meta: [] as { id: string; attrs: unknown }[],
}

function chain(table: string) {
  const q: Record<string, unknown> = {}
  const self = () => q
  const write = (op: string) => (row: unknown) => {
    state.writes.push({ table, op, row })
    return q
  }
  Object.assign(q, {
    select: self,
    eq: self,
    not: self,
    order: self,
    limit: self,
    upsert: write('upsert'),
    insert: write('insert'),
    update: write('update'),
    maybeSingle: async () => ({ data: table === 'current_consents' ? { granted: state.consent } : null }),
    then: (ok: (v: unknown) => void) => ok({ error: null, data: [] }),
  })
  return q
}
vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: () => ({
    from: chain,
    auth: {
      admin: {
        updateUserById: async (id: string, attrs: unknown) => {
          state.meta.push({ id, attrs })
          return { error: null }
        },
        getUserById: async (id: string) =>
          id === USER
            ? { data: { user: { id, app_metadata: { health_token_v: state.version } } }, error: null }
            : { data: { user: null }, error: { message: 'not found' } },
      },
    },
  }),
}))
vi.mock('@/lib/supabase/env', () => ({ isSupabaseConfigured: () => true }))

const { POST } = await import('./route')
const call = (body: unknown, token?: string) =>
  POST(
    new Request('https://app.test/api/health/import', {
      method: 'POST',
      headers: token ? { authorization: `Bearer ${token}` } : {},
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  )

beforeEach(() => {
  process.env.HEALTH_IMPORT_SECRET = KEY
  state.version = 2
  state.consent = true
  state.writes = []
  state.meta = []
})

describe('POST /api/health/import', () => {
  it('saves the day for a valid current token', async () => {
    const res = await call({ steps: 8000, sleep_hours: '7,5' }, makeHealthToken(KEY, USER, 2))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ ok: true, saved: { days: 1, recovery: 1, sleep: 1, weight: 0 } })
    expect(state.writes.map((w) => w.table)).toEqual(['recovery_logs', 'sleep_logs'])
    expect(state.writes[0].row).toMatchObject({ user_id: USER, steps: 8000 })
    // the last sync is noted on the account, keeping the token version
    expect(state.meta[0]).toMatchObject({
      id: USER,
      attrs: { app_metadata: { health_token_v: 2, health_last_days: 1 } },
    })
  })
  it('refuses no token, a forged one, an old version and a revoked account', async () => {
    expect((await call({ steps: 1 })).status).toBe(401)
    expect((await call({ steps: 1 }, makeHealthToken('other', USER, 2))).status).toBe(401)
    expect((await call({ steps: 1 }, makeHealthToken(KEY, USER, 1))).status).toBe(401)
    state.version = null
    expect((await call({ steps: 1 }, makeHealthToken(KEY, USER, 2))).status).toBe(401)
    expect(state.writes).toHaveLength(0)
  })
  it('stores nothing without health-data consent', async () => {
    state.consent = false
    expect((await call({ steps: 1 }, makeHealthToken(KEY, USER, 2))).status).toBe(403)
    expect(state.writes).toHaveLength(0)
  })
  it('answers bad JSON and bad bodies with 400', async () => {
    const token = makeHealthToken(KEY, USER, 2)
    expect((await call('{oops', token)).status).toBe(400)
    expect((await call('"text"', token)).status).toBe(400)
  })
  it('is switched off without a signing key', async () => {
    delete process.env.HEALTH_IMPORT_SECRET
    const prev = process.env.SUPABASE_SERVICE_ROLE_KEY
    delete process.env.SUPABASE_SERVICE_ROLE_KEY
    expect((await call({ steps: 1 }, 'blh.x')).status).toBe(503)
    process.env.SUPABASE_SERVICE_ROLE_KEY = prev
  })
})
