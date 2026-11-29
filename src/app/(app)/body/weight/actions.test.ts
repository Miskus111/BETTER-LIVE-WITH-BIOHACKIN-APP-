import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidatePath: () => {} }))
const writes: string[] = []
let readError: unknown = null
const q = {
  select: () => q,
  eq: () => q,
  limit: () => q,
  maybeSingle: async () => ({ data: null, error: readError }),
}
vi.mock('@/lib/auth', () => ({
  getSession: async () => ({
    user: { id: 'u1' },
    healthConsent: true,
    supabase: {
      from: () => ({
        ...q,
        insert: async () => (writes.push('insert'), { error: null }),
        update: () => ({ eq: async () => (writes.push('update'), { error: null }) }),
      }),
    },
  }),
}))

const { saveMeasurement } = await import('./actions')
const input = {
  date: '2026-11-29',
  weight_kg: null,
  waist_cm: 80,
  hips_cm: null,
  chest_cm: null,
  arm_cm: null,
  thigh_cm: null,
}

describe('saveMeasurement', () => {
  beforeEach(() => {
    writes.length = 0
  })
  it('does not add a second entry for the day when it cannot tell whether one exists', async () => {
    readError = { message: 'timeout' }
    expect(await saveMeasurement(input)).toEqual({ ok: false, error: 'timeout' })
    expect(writes).toEqual([])
  })
  it('adds the entry when the day has none', async () => {
    readError = null
    expect(await saveMeasurement(input)).toEqual({ ok: true })
    expect(writes).toEqual(['insert'])
  })
})
