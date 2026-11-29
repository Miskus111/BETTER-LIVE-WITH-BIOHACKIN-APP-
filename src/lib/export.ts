/**
 * Every table that holds a user's own data — GDPR Art. 15/20 export. RLS limits each query to the caller's rows;
 * the shared catalogues (exercises, foods, …) also show global rows, so those are filtered to the caller's own.
 */
export const EXPORT_TABLES: { table: string; order: string; own?: 'owner_id' }[] = [
  ...[
    'profiles',
    'goals',
    'consents',
    'routines',
    'routine_exercises',
    'workouts',
    'workout_sets',
    'sport_sessions',
    'personal_records',
    'body_measurements',
    'progress_photos',
    'food_logs',
    'meal_plans',
    'meal_plan_items',
    'user_supplements',
    'supplement_logs',
    'pain_reports',
    'sleep_logs',
    'recovery_logs',
    'lab_reports',
    'lab_values',
    'body_composition',
    'coach_conversations',
    'coach_messages',
    'orders',
  ].map((table) => ({ table, order: 'id' })),
  { table: 'preferences', order: 'user_id' },
  { table: 'subscriptions', order: 'user_id' },
  { table: 'ai_usage', order: 'day' },
  ...['exercises', 'foods', 'recipes', 'mobility_exercises', 'mobility_routines'].map((table) => ({
    table,
    order: 'id',
    own: 'owner_id' as const,
  })),
]

type Res = PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>
type Query = {
  eq: (c: string, v: string) => Query
  order: (c: string) => Query
  range: (a: number, b: number) => Res
}
export type ExportDb = { from: (t: string) => { select: (c: string) => Query } }

/** PostgREST returns at most 1000 rows per request: page through in a fixed order so nothing repeats or goes missing. */
export const PAGE = 1000

/** All of a user's rows per table. Throws when any query fails: an export that silently lacks data is worse. */
export async function collectExport(db: ExportDb, userId: string): Promise<Record<string, unknown[]>> {
  const all = async ({ table, order, own }: (typeof EXPORT_TABLES)[number]) => {
    const rows: unknown[] = []
    for (let from = 0; ; from += PAGE) {
      let q = db.from(table).select('*')
      if (own) q = q.eq(own, userId)
      const { data, error } = await q.order(order).range(from, from + PAGE - 1)
      if (error) throw new Error(`${table}: ${error.message}`)
      rows.push(...(data ?? []))
      if (!data || data.length < PAGE) return rows
    }
  }
  const out: Record<string, unknown[]> = {}
  for (const [t, rows] of await Promise.all(EXPORT_TABLES.map(async (t) => [t.table, await all(t)] as const)))
    out[t] = rows
  return out
}
