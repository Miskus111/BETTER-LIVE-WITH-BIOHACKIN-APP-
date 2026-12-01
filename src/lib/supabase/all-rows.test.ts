import { describe, expect, it } from 'vitest'
import { API_ROWS, allRows } from './all-rows'

// a fake API that, like PostgREST, never returns more than API_ROWS rows per request
const table = (n: number, failAt?: number) => {
  const rows = Array.from({ length: n }, (_, i) => i)
  const calls: [number, number][] = []
  const page = async (from: number, to: number) => {
    calls.push([from, to])
    if (failAt !== undefined && from >= failAt) return { data: null, error: { message: 'boom' } }
    return { data: rows.slice(from, Math.min(to + 1, from + API_ROWS)), error: null }
  }
  return { page, calls }
}

describe('allRows', () => {
  it('reads past the API row cap (one request returned only the first 1000 sets)', async () => {
    const { page } = table(2500)
    const r = await allRows(page)
    expect(r.data).toHaveLength(2500)
    expect(r.data.at(-1)).toBe(2499)
    expect(r).toMatchObject({ error: null, truncated: false })
  })

  it('stops after a short page, including an exact multiple of the cap', async () => {
    const { page, calls } = table(2000)
    expect((await allRows(page)).data).toHaveLength(2000)
    expect(calls).toHaveLength(3)
    const empty = table(0)
    expect((await allRows(empty.page)).data).toEqual([])
    expect(empty.calls).toHaveLength(1)
  })

  it('reports a failed page instead of looking like less data', async () => {
    const r = await allRows(table(3000, 1000).page)
    expect(r.error).toEqual({ message: 'boom' })
    expect(r.data).toHaveLength(1000)
  })

  it('bounds the work and says the result is truncated', async () => {
    const { page, calls } = table(5000)
    const r = await allRows(page, 2500)
    expect(r.data).toHaveLength(2500)
    expect(r.truncated).toBe(true)
    expect(calls.at(-1)).toEqual([2000, 2499])
  })
})
