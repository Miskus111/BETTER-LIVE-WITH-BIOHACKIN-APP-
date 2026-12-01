import { nightBefore, type HealthDay } from './import'

type Result = { error: { message: string } | null; data?: unknown }
/** The slice of the Supabase client this needs (the service-role client: rows are written for `userId`). */
export interface HealthDb {
  from: (t: string) => any // eslint-disable-line @typescript-eslint/no-explicit-any
}

export interface ImportSummary {
  days: number
  recovery: number
  sleep: number
  weight: number
}

const check = (r: Result, what: string) => {
  if (r.error) throw new Error(`${what}: ${r.error.message}`)
}

/**
 * Writes imported days into the same tables the check-in and weight log use. Only the fields a day carries are
 * written, so values typed in the app for other fields stay; a day's weigh-in replaces that day's imported one.
 */
export async function storeHealthDays(
  db: HealthDb,
  userId: string,
  days: HealthDay[],
): Promise<ImportSummary> {
  const sum: ImportSummary = { days: days.length, recovery: 0, sleep: 0, weight: 0 }
  for (const d of days) {
    const recovery = Object.fromEntries(
      (['steps', 'water_ml', 'resting_hr', 'hrv_ms'] as const)
        .filter((k) => d[k] !== undefined)
        .map((k) => [k, d[k]]),
    )
    if (Object.keys(recovery).length) {
      check(
        await db
          .from('recovery_logs')
          .upsert(
            { user_id: userId, logged_on: d.date, source: 'health', ...recovery },
            { onConflict: 'user_id,logged_on' },
          ),
        'recovery_logs',
      )
      sum.recovery++
    }
    if (d.sleep_min !== undefined) {
      check(
        await db
          .from('sleep_logs')
          .upsert(
            { user_id: userId, night_of: nightBefore(d.date), duration_min: d.sleep_min },
            { onConflict: 'user_id,night_of' },
          ),
        'sleep_logs',
      )
      sum.sleep++
    }
    if (d.weight_kg !== undefined) {
      // body_measurements has no one-per-day key: update the day's weigh-in, or add one
      const found = await db
        .from('body_measurements')
        .select('id')
        .eq('user_id', userId)
        .eq('measured_at', d.date)
        .not('weight_kg', 'is', null)
        .order('id', { ascending: false })
        .limit(1)
      check(found, 'body_measurements')
      const id = (found.data as { id: string }[] | null)?.[0]?.id
      check(
        id
          ? await db
              .from('body_measurements')
              .update({ weight_kg: d.weight_kg })
              .eq('id', id)
              .eq('user_id', userId)
          : await db
              .from('body_measurements')
              .insert({ user_id: userId, measured_at: d.date, weight_kg: d.weight_kg }),
        'body_measurements',
      )
      sum.weight++
    }
  }
  return sum
}
