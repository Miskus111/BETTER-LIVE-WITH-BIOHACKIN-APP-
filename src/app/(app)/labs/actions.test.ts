import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidatePath: () => {} }))
const calls: string[] = []
let readError: unknown = null
vi.mock('@/lib/auth', () => ({
  getSession: async () => ({
    user: { id: 'u1' },
    healthConsent: true,
    supabase: {
      storage: { from: () => ({ remove: async () => (calls.push('remove'), {}) }) },
      from: (t: string) => ({
        insert: () => (
          calls.push(`insert ${t}`),
          { select: () => ({ single: async () => ({ data: { id: 'r1' } }) }) }
        ),
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: readError ? null : { storage_path: 'u1/a.pdf' },
              error: readError,
            }),
          }),
        }),
        delete: () => ({ eq: async () => (calls.push(`delete ${t}`), { error: null }) }),
      }),
    },
  }),
}))

const { saveLabReport, deleteLabReport } = await import('./actions')
const id = '11111111-1111-4111-8111-111111111111'

beforeEach(() => {
  calls.length = 0
  readError = null
})

describe('lab report actions', () => {
  it('does not store an empty report when every row was unticked', async () => {
    const r = await saveLabReport({
      kind: 'blood',
      taken_on: '2026-11-29',
      lab_name: null,
      storage_path: null,
      rows: [],
      inbody: null,
    })
    expect(r).toEqual({ ok: false, error: 'empty' })
    expect(calls).toEqual([])
  })

  it('says whether deleting worked', async () => {
    expect(await deleteLabReport(id)).toEqual({ ok: true })
    expect(calls).toEqual(['delete lab_reports', 'remove'])
    readError = { message: 'timeout' }
    expect(await deleteLabReport(id)).toEqual({ ok: false })
  })
})
