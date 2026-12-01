import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/env'
import { healthTokenKey, readHealthToken } from '@/lib/health/token'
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
  const key = healthTokenKey()
  if (!isSupabaseConfigured() || !key) return json({ ok: false, error: 'not_configured' }, 503)

  const auth = req.headers.get('authorization') ?? ''
  // header only: a token in the address would end up in access logs
  const raw = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7) : null
  const claim = raw ? readHealthToken(key, raw) : null
  if (!claim) return json({ ok: false, error: 'invalid_token' }, 401)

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

  const db = createServiceClient()
  const { data: who, error: whoError } = await db.auth.admin.getUserById(claim.userId)
  if (whoError || !who?.user) return json({ ok: false, error: 'invalid_token' }, 401)
  if (who.user.app_metadata?.health_token_v !== claim.version)
    return json({ ok: false, error: 'revoked_token' }, 401)
  // health data are stored only with the person's current consent (GDPR art. 9)
  const { data: consent } = await (db as unknown as HealthDb)
    .from('current_consents')
    .select('granted')
    .eq('user_id', claim.userId)
    .eq('kind', 'health_data')
    .maybeSingle()
  if (consent?.granted !== true) return json({ ok: false, error: 'no_consent' }, 403)

  try {
    const saved = await storeHealthDays(db as unknown as HealthDb, claim.userId, parsed.days)
    // when data last arrived, for "last sync" in Settings; a failure here must not fail the import
    const { error: metaError } = await db.auth.admin.updateUserById(claim.userId, {
      app_metadata: {
        ...who.user.app_metadata,
        health_last_import: new Date().toISOString(),
        health_last_days: saved.days,
      },
    })
    if (metaError) console.error('[health-import] last-sync not recorded', metaError.message)
    return json({ ok: true, saved, skipped: parsed.skipped })
  } catch (e) {
    console.error('[health-import] failed', e instanceof Error ? e.message : e)
    return json({ ok: false, error: 'save_failed' }, 500)
  }
}
