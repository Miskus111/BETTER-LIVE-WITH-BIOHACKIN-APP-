import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
const failing = {
  from: () => ({
    select: () => {
      const q = {
        eq: () => q,
        order: () => q,
        range: async () => ({ data: null, error: { message: 'down' } }),
      }
      return q
    },
  }),
}
vi.mock('@/lib/auth', () => ({
  getSession: async () => ({ user: { id: 'u1', email: 'a@b.c' }, supabase: failing }),
}))

describe('GET /api/me/export', () => {
  it('sends you back to settings with a message instead of an incomplete file', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { GET } = await import('./route')
    const r = await GET(new Request('https://app.example/api/me/export'))
    expect(r.status).toBe(303)
    expect(r.headers.get('location')).toBe('https://app.example/settings?export=error')
  })
})
