'use server'
import { getSession } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { healthTokenKey, makeHealthToken } from '@/lib/health/token'
import { parseHealthPayload } from '@/lib/health/import'
import { storeHealthDays, type HealthDb, type ImportSummary } from '@/lib/health/store'
import { pragueDay } from '@/lib/dates'
import { revalidatePath } from 'next/cache'

type Meta = { health_token_n?: number; health_token_v?: number | null }

/** Reads and writes the token version on the account (app metadata: the person can't change it themselves). */
async function setVersion(userId: string, next: (m: Meta) => Meta) {
  const admin = createServiceClient()
  const { data, error } = await admin.auth.admin.getUserById(userId)
  if (error || !data.user) throw new Error(error?.message ?? 'no user')
  const meta = next((data.user.app_metadata ?? {}) as Meta)
  const { error: up } = await admin.auth.admin.updateUserById(userId, {
    app_metadata: { ...data.user.app_metadata, ...meta },
  })
  if (up) throw new Error(up.message)
  return meta
}

/**
 * A new import token for Apple Health / Health Connect. Shown once: only its version is stored, and any token
 * made before stops working. The counter only grows, so a revoked token never becomes valid again.
 */
export async function createHealthToken(): Promise<{ ok: boolean; token?: string; error?: string }> {
  const s = await getSession()
  if (!s?.healthConsent) return { ok: false, error: 'unauthorized' }
  const key = healthTokenKey()
  if (!key) return { ok: false, error: 'not_configured' }
  try {
    const meta = await setVersion(s.user.id, (m) => {
      const n = (m.health_token_n ?? 0) + 1
      return { health_token_n: n, health_token_v: n }
    })
    return { ok: true, token: makeHealthToken(key, s.user.id, meta.health_token_v!) }
  } catch (e) {
    console.error('[health-token] create failed', e instanceof Error ? e.message : e)
    return { ok: false, error: 'failed' }
  }
}

/** Switches the import off: no token works until a new one is made. */
export async function revokeHealthToken(): Promise<{ ok: boolean; error?: string }> {
  const s = await getSession()
  if (!s) return { ok: false, error: 'unauthorized' }
  try {
    await setVersion(s.user.id, (m) => ({ health_token_n: m.health_token_n ?? 0, health_token_v: null }))
    return { ok: true }
  } catch (e) {
    console.error('[health-token] revoke failed', e instanceof Error ? e.message : e)
    return { ok: false, error: 'failed' }
  }
}

/**
 * Imports days from a file the person picked (CSV or JSON, read in the browser), as the signed-in user: the same
 * checks and tables as the automation endpoint, under the person's own row-level security.
 */
export async function importHealthFile(
  body: unknown,
): Promise<{ ok: boolean; saved?: ImportSummary; skipped?: number; error?: string }> {
  const s = await getSession()
  if (!s?.healthConsent) return { ok: false, error: 'unauthorized' }
  const parsed = parseHealthPayload(body, pragueDay(new Date()))
  if (!parsed.ok) return { ok: false, error: 'invalid' }
  if (!parsed.days.length) return { ok: false, error: 'empty' }
  try {
    const saved = await storeHealthDays(s.supabase as unknown as HealthDb, s.user.id, parsed.days)
    revalidatePath('/today')
    revalidatePath('/body')
    return { ok: true, saved, skipped: parsed.skipped }
  } catch (e) {
    console.error('[health-file] failed', e instanceof Error ? e.message : e)
    return { ok: false, error: 'failed' }
  }
}
