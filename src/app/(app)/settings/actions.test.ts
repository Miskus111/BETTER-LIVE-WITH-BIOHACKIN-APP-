import { beforeEach, describe, expect, it, vi } from 'vitest'

const redirect = vi.fn((to: string) => {
  throw new Error(`REDIRECT ${to}`)
})
vi.mock('next/navigation', () => ({ redirect: (to: string) => redirect(to) }))
vi.mock('server-only', () => ({}))

const insert = vi.fn()
const list = vi.fn()
const remove = vi.fn()
const deleteUser = vi.fn()
vi.mock('@/lib/auth', () => ({
  getSession: async () => ({
    user: { id: 'u1' },
    supabase: { from: () => ({ insert }), auth: { signOut: async () => ({}) } },
  }),
}))
vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: () => ({
    storage: { from: () => ({ list, remove }) },
    auth: { admin: { deleteUser } },
  }),
}))

const { withdrawHealthConsent, deleteAccount } = await import('./actions')
const confirmed = () => {
  const f = new FormData()
  f.set('confirm', 'smazat')
  return f
}

beforeEach(() => vi.clearAllMocks())

describe('withdrawHealthConsent', () => {
  it('reports an error instead of claiming the consent was withdrawn', async () => {
    insert.mockResolvedValue({ error: { message: 'down' } })
    await expect(withdrawHealthConsent()).rejects.toThrow('REDIRECT /settings?consent=error')
  })
  it('goes to the consent step once the withdrawal is recorded', async () => {
    insert.mockResolvedValue({ error: null })
    await expect(withdrawHealthConsent()).rejects.toThrow('REDIRECT /onboarding?step=consent')
  })
})

describe('deleteAccount', () => {
  it('keeps the account when the files cannot be listed (no orphaned health files)', async () => {
    list.mockResolvedValue({ data: null, error: { message: 'down' } })
    await expect(deleteAccount(confirmed())).rejects.toThrow('REDIRECT /settings?delete=error')
    expect(deleteUser).not.toHaveBeenCalled()
  })
  it('removes the files of both buckets, then the account', async () => {
    list.mockResolvedValueOnce({ data: [{ name: 'a.jpg' }], error: null })
    list.mockResolvedValueOnce({ data: [], error: null })
    remove.mockResolvedValue({ error: null })
    deleteUser.mockResolvedValue({ error: null })
    await expect(deleteAccount(confirmed())).rejects.toThrow('REDIRECT /?deleted=1')
    expect(remove).toHaveBeenCalledWith(['u1/a.jpg'])
    expect(deleteUser).toHaveBeenCalledWith('u1')
  })
})
