import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

/** A fake PostgREST that records every insert per table. */
const inserts: Record<string, unknown[]> = {}
function chain(table: string) {
  const q: Record<string, unknown> = {}
  const self = () => q
  Object.assign(q, {
    select: self,
    eq: self,
    in: self,
    order: self,
    limit: async () => ({ data: [] }),
    gte: async () => ({ count: 0 }),
    maybeSingle: async () => ({ data: null }),
    update: self,
    insert: (rows: unknown) => {
      ;(inserts[table] ??= []).push(rows)
      return {
        select: () => ({
          single: async () => ({ data: { id: '11111111-1111-4111-8111-111111111111' }, error: null }),
        }),
        then: (ok: (v: unknown) => void) => ok({ error: null }),
      }
    },
  })
  return q
}
vi.mock('@/lib/auth', () => ({
  getSession: async () => ({ user: { id: 'u1' }, healthConsent: true, supabase: { from: chain } }),
}))
vi.mock('@/lib/plan', () => ({ getPlan: async () => 'free' }))
vi.mock('@/lib/ai/client', () => ({ AI_MODEL: 'm', fallbackParams: () => ({}), getAnthropic: () => ({}) }))
const reserve = vi.fn()
vi.mock('@/lib/ai/usage', () => ({
  reserveAiCall: (...a: unknown[]) => reserve(...a),
  addTokens: async () => {},
  usageDayStart: () => '2026-11-29T00:00:00Z',
}))

const { POST } = await import('./route')
const ask = (message: string) =>
  POST(new Request('https://app.example/api/coach', { method: 'POST', body: JSON.stringify({ message }) }))

beforeEach(() => {
  for (const k of Object.keys(inserts)) delete inserts[k]
})

describe('POST /api/coach', () => {
  it('at the daily limit refuses without leaving an empty conversation behind', async () => {
    reserve.mockResolvedValue(false)
    const r = await ask('Kolik bílkovin denně?')
    expect(r.status).toBe(429)
    expect(inserts.coach_conversations).toBeUndefined()
    expect(inserts.coach_messages).toBeUndefined()
  })

  it('an emergency gets the fixed reply, saved in a new conversation, without using the daily quota', async () => {
    reserve.mockClear()
    const r = await ask('chest pain when running')
    const body = await r.json()
    expect(body.safety).toBe('emergency')
    expect(body.conversationId).toBe('11111111-1111-4111-8111-111111111111')
    expect(inserts.coach_conversations).toHaveLength(1)
    expect(inserts.coach_messages).toHaveLength(1)
    expect(reserve).not.toHaveBeenCalled()
  })
})
