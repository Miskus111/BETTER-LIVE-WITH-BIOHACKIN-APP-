import { NextResponse } from 'next/server'
import { healthAuth } from '@/lib/health/auth'
import { buildHealthExport } from '@/lib/health/export'
import type { HealthDb } from '@/lib/health/store'
import { pragueDay, pragueMidnight } from '@/lib/dates'

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'cache-control': 'no-store' } })

/**
 * The other direction: a day's workouts, food (kcal and macros) and water from the app, for an iOS Shortcut or
 * Android automation to write into Apple Health / Health Connect. Same token as the import; `?date=YYYY-MM-DD`
 * (Prague day, default today).
 */
export async function GET(req: Request) {
  const a = await healthAuth(req)
  if (!a.ok) return json({ ok: false, error: a.error }, a.status)
  const today = pragueDay(new Date())
  const date = new URL(req.url).searchParams.get('date') ?? today
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || date > today)
    return json({ ok: false, error: 'invalid_date' }, 400)
  const from = pragueMidnight(date).toISOString()
  const next = new Date(Date.parse(`${date}T00:00:00Z`) + 864e5).toISOString().slice(0, 10)
  const to = pragueMidnight(next).toISOString()
  // the service-role client sees every account: each query is limited to this person
  const db = a.db as unknown as HealthDb
  const loaded = await Promise.all([
    db
      .from('workouts')
      .select('name, started_at, finished_at')
      .eq('user_id', a.userId)
      .gte('started_at', from)
      .lt('started_at', to)
      .order('started_at', { ascending: false })
      .limit(50),
    db
      .from('sport_sessions')
      .select('sport, started_at, duration_min')
      .eq('user_id', a.userId)
      .gte('started_at', from)
      .lt('started_at', to)
      .order('started_at', { ascending: false })
      .limit(50),
    db
      .from('food_logs')
      .select('kcal, protein_g, carbs_g, fat_g, fiber_g')
      .eq('user_id', a.userId)
      .eq('logged_on', date)
      .order('created_at', { ascending: false })
      .limit(500),
    db.from('recovery_logs').select('water_ml').eq('user_id', a.userId).eq('logged_on', date).maybeSingle(),
  ])
  if (loaded.some((r: { error: unknown }) => r.error)) return json({ ok: false, error: 'load_failed' }, 500)
  const [w, s, f, r] = loaded
  return json({
    ok: true,
    ...buildHealthExport({
      date,
      workouts: w.data ?? [],
      sports: s.data ?? [],
      food: f.data ?? [],
      water_ml: r.data?.water_ml ?? null,
    }),
  })
}
