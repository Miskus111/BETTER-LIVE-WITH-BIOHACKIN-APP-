import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { collectExport, EXPORT_TABLES, PAGE, type ExportDb } from './export'

/** A fake PostgREST: `rows` per table, optional failing table; records the filters used. */
function fakeDb(rows: Record<string, unknown[]>, failing?: string) {
  const calls: { table: string; eq?: [string, string]; order?: string; from: number }[] = []
  const db: ExportDb = {
    from: (table) => ({
      select: () => {
        const c: (typeof calls)[number] = { table, from: 0 }
        const q = {
          eq: (col: string, v: string) => ((c.eq = [col, v]), q),
          order: (col: string) => ((c.order = col), q),
          range: async (a: number, b: number) => {
            c.from = a
            calls.push(c)
            if (table === failing) return { data: null, error: { message: 'down' } }
            return { data: (rows[table] ?? []).slice(a, b + 1), error: null }
          },
        }
        return q
      },
    }),
  }
  return { db, calls }
}

describe('collectExport', () => {
  it('covers every table with a user column in the migrations', () => {
    const dir = 'supabase/migrations'
    const sql = readdirSync(dir)
      .map((f) => readFileSync(`${dir}/${f}`, 'utf8'))
      .join('\n')
    const userTables = [...sql.matchAll(/create table public\.(\w+) \(([\s\S]*?)\n\);/g)]
      .filter(([, name, body]) => name === 'profiles' || /\b(user_id|owner_id)\b/.test(body))
      .map(([, name]) => name)
    // these reach the user only through a parent row that is exported (cascade children carry no user column)
    expect(userTables.filter((t) => !EXPORT_TABLES.some((e) => e.table === t))).toEqual([])
  })

  it('pages through more than one page in a fixed order', async () => {
    const many = Array.from({ length: PAGE + 5 }, (_, i) => ({ id: i }))
    const { db, calls } = fakeDb({ food_logs: many })
    const out = await collectExport(db, 'u1')
    expect(out.food_logs).toHaveLength(PAGE + 5)
    expect(calls.filter((c) => c.table === 'food_logs').map((c) => [c.from, c.order])).toEqual([
      [0, 'id'],
      [PAGE, 'id'],
    ])
  })

  it('exports only the own rows of shared catalogues', async () => {
    const { db, calls } = fakeDb({})
    await collectExport(db, 'u1')
    expect(calls.find((c) => c.table === 'exercises')?.eq).toEqual(['owner_id', 'u1'])
    expect(calls.find((c) => c.table === 'food_logs')?.eq).toBeUndefined()
  })

  it('fails instead of returning an export with a table silently empty', async () => {
    const { db } = fakeDb({}, 'lab_values')
    await expect(collectExport(db, 'u1')).rejects.toThrow('lab_values')
  })
})
