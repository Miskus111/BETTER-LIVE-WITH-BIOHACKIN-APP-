'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { getSession } from '@/lib/auth'
import { CHECKIN_LIMITS } from '@/lib/today/checkin'
import { addWaterMl } from '@/lib/today/water'
import { pragueDay } from '@/lib/dates'

const lim = (k: keyof typeof CHECKIN_LIMITS) => {
  const l = CHECKIN_LIMITS[k]
  return (l.int ? z.number().int() : z.number()).min(l.min).max(l.max).nullable()
}
const CheckIn = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sleep_hours: lim('sleep_hours'),
  sleep_quality: lim('sleep_quality'),
  steps: lim('steps'),
  water_ml: lim('water_ml'),
  hrv_ms: lim('hrv_ms'),
  resting_hr: lim('resting_hr'),
  stress: lim('stress'),
})
export type CheckInInput = z.infer<typeof CheckIn>

type Db = { from: (t: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any

/**
 * Daily check-in: last night's sleep + today's recovery markers (one row per day, upserted). The form is
 * prefilled with the day's saved values, so an empty field is a deliberate clear and is written as null.
 */
export async function saveCheckIn(input: CheckInInput): Promise<{ ok: boolean; error?: string }> {
  const s = await getSession()
  if (!s?.healthConsent) return { ok: false, error: 'unauthorized' }
  const p = CheckIn.safeParse(input)
  if (!p.success) return { ok: false, error: 'invalid' }
  const d = p.data
  const db = s.supabase as unknown as Db
  const night = new Date(`${d.date}T12:00:00`)
  night.setDate(night.getDate() - 1)
  if (d.sleep_hours !== null || d.sleep_quality !== null) {
    const { error } = await db.from('sleep_logs').upsert(
      {
        user_id: s.user.id,
        night_of: night.toISOString().slice(0, 10),
        duration_min: d.sleep_hours === null ? null : Math.round(d.sleep_hours * 60),
        quality: d.sleep_quality,
      },
      { onConflict: 'user_id,night_of' },
    )
    if (error) return { ok: false, error: error.message }
  }
  const { error } = await db.from('recovery_logs').upsert(
    {
      user_id: s.user.id,
      logged_on: d.date,
      // typed in the app: the day no longer shows as synced from Health
      source: 'manual',
      steps: d.steps,
      water_ml: d.water_ml,
      hrv_ms: d.hrv_ms,
      resting_hr: d.resting_hr,
      stress: d.stress,
    },
    { onConflict: 'user_id,logged_on' },
  )
  if (error) return { ok: false, error: error.message }
  revalidatePath('/today')
  return { ok: true }
}

/**
 * Adds (or, negative, takes back) a glass of water to today's check-in and returns the new total. Only water_ml is
 * written, so the day's other check-in values stay as they are; the total is read here, not trusted from the client.
 */
export async function addWater(deltaMl: number): Promise<{ ok: boolean; waterMl?: number; error?: string }> {
  const s = await getSession()
  if (!s?.healthConsent) return { ok: false, error: 'unauthorized' }
  const delta = z.number().int().min(-2000).max(2000).safeParse(deltaMl)
  if (!delta.success || delta.data === 0) return { ok: false, error: 'invalid' }
  const db = s.supabase as unknown as Db
  const today = pragueDay(new Date())
  const cur = await db.from('recovery_logs').select('water_ml').eq('logged_on', today).maybeSingle()
  if (cur.error) return { ok: false, error: cur.error.message }
  const waterMl = addWaterMl(cur.data?.water_ml ?? null, delta.data)
  const { error } = await db
    .from('recovery_logs')
    .upsert({ user_id: s.user.id, logged_on: today, water_ml: waterMl }, { onConflict: 'user_id,logged_on' })
  if (error) return { ok: false, error: error.message }
  revalidatePath('/today')
  return { ok: true, waterMl }
}
