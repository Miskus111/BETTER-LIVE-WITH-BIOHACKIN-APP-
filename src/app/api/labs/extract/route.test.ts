import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('@/lib/auth', () => ({
  getSession: async () => ({ user: { id: 'u1' }, healthConsent: true, supabase: {} }),
}))
vi.mock('@/lib/plan', () => ({ gate: async () => ({ allowed: true }), getPlan: async () => 'pro' }))
const parse = vi.fn()
vi.mock('@/lib/ai/client', () => ({
  AI_MODEL: 'm',
  fallbackParams: () => ({}),
  getAnthropic: () => ({ beta: { messages: { parse: (...a: unknown[]) => parse(...a) } } }),
}))
const release = vi.fn()
vi.mock('@/lib/ai/usage', () => ({
  reserveAiCall: async () => true,
  releaseAiCall: (...a: unknown[]) => release(...a),
  addTokens: async () => {},
  usageDay: () => '2026-11-29',
}))

const { POST } = await import('./route')
const Anthropic = (await import('@anthropic-ai/sdk')).default

describe('POST /api/labs/extract', () => {
  it('gives the daily AI call back when the AI service fails before reading the file', async () => {
    parse.mockRejectedValue(Object.assign(Object.create(Anthropic.APIError.prototype), { status: 529 }))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const form = new FormData()
    form.set(
      'file',
      new File([new TextEncoder().encode('%PDF-1.4\n%')], 'labs.pdf', { type: 'application/pdf' }),
    )
    const r = await POST(new Request('https://app.example/api/labs/extract', { method: 'POST', body: form }))
    expect(r.status).toBe(502)
    expect(release).toHaveBeenCalledWith('u1', '2026-11-29')
  })
})
