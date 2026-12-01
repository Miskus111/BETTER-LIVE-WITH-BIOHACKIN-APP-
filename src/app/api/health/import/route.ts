import { NextResponse } from 'next/server'
import { healthAuth } from '@/lib/health/auth'
import { parseHealthPayload } from '@/lib/health/import'
import { storeHealthDays, type HealthDb } from '@/lib/health/store'
import { pragueDay } from '@/lib/dates'

const MAX_BYTES = 64 * 1024
const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'cache-control': 'no-store' } })

/**
 * Apple Health (an iOS Shortcut) or Health Connect (an Android automation) sends the day's steps, sleep, heart
 * rate, HRV, water and weight here with the person's import token (Authorization: Bearer blh.…).
 * The token is checked against the version stored on the account, so a new or revoked token stops older ones.
 */
export async function POST(req: Request) {
  const a = await healthAuth(req)
  if (!a.ok) return json({ ok: false, error: a.error }, a.status)

  const text = await req.text()
  if (text.length > MAX_BYTES) return json({ ok: false, error: 'too_large' }, 413)
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400)
  }
  const parsed = parseHealthPayload(body, pragueDay(new Date()))
  if (!parsed.ok) return json({ ok: false, error: 'invalid_body', detail: parsed.error }, 400)

  try {
    const saved = await storeHealthDays(a.db as unknown as HealthDb, a.userId, parsed.days)
    // when data last arrived, for "last sync" in Settings; a failure here must not fail the import
    const { error: metaError } = await a.db.auth.admin.updateUserById(a.userId, {
      app_metadata: { ...a.meta, health_last_import: new Date().toISOString(), health_last_days: saved.days },
    })
    if (metaError) console.error('[health-import] last-sync not recorded', metaError.message)
    return json({ ok: true, saved, skipped: parsed.skipped })
  } catch (e) {
    console.error('[health-import] failed', e instanceof Error ? e.message : e)
    return json({ ok: false, error: 'save_failed' }, 500)
  }
}
