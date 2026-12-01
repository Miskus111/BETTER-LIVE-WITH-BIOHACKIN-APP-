import 'server-only'
import { createServiceClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/env'
import { healthTokenKey, readHealthToken } from './token'
import type { HealthDb } from './store'

type Admin = ReturnType<typeof createServiceClient>
export type HealthAuth =
  | { ok: true; userId: string; db: Admin; meta: Record<string, unknown> }
  | { ok: false; status: number; error: string }

/**
 * Checks an import/export request: a signed token in `Authorization: Bearer …` (never in the address: it would
 * end up in access logs), the version the account currently accepts, and the person's health-data consent.
 */
export async function healthAuth(req: Request): Promise<HealthAuth> {
  const key = healthTokenKey()
  if (!isSupabaseConfigured() || !key) return { ok: false, status: 503, error: 'not_configured' }
  const auth = req.headers.get('authorization') ?? ''
  const raw = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7) : null
  const claim = raw ? readHealthToken(key, raw) : null
  if (!claim) return { ok: false, status: 401, error: 'invalid_token' }
  const db = createServiceClient()
  const { data: who, error } = await db.auth.admin.getUserById(claim.userId)
  if (error || !who?.user) return { ok: false, status: 401, error: 'invalid_token' }
  if (who.user.app_metadata?.health_token_v !== claim.version)
    return { ok: false, status: 401, error: 'revoked_token' }
  // health data move only with the person's current consent (GDPR art. 9)
  const { data: consent } = await (db as unknown as HealthDb)
    .from('current_consents')
    .select('granted')
    .eq('user_id', claim.userId)
    .eq('kind', 'health_data')
    .maybeSingle()
  if (consent?.granted !== true) return { ok: false, status: 403, error: 'no_consent' }
  return { ok: true, userId: claim.userId, db, meta: who.user.app_metadata ?? {} }
}
