import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * Personal import tokens for Apple Health / Health Connect automations: `blh.<user id>.<version>.<signature>`.
 * The signature is an HMAC of user id and version with a server key, so nothing secret is stored; the version
 * the user's account accepts lives in its app metadata, and bumping or clearing it revokes every older token.
 */
const PREFIX = 'blh'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

const sign = (key: string, userId: string, version: number) =>
  createHmac('sha256', key).update(`${userId}:${version}`).digest('base64url')

export function makeHealthToken(key: string, userId: string, version: number): string {
  return `${PREFIX}.${userId}.${version}.${sign(key, userId, version)}`
}

/** The user and version a token claims, when its signature is right; null otherwise. */
export function readHealthToken(key: string, token: string): { userId: string; version: number } | null {
  const parts = token.trim().split('.')
  if (parts.length !== 4 || parts[0] !== PREFIX) return null
  const [, userId, v, sig] = parts
  const version = Number(v)
  if (!UUID.test(userId) || !Number.isInteger(version) || version < 1) return null
  const want = Buffer.from(sign(key, userId, version))
  const got = Buffer.from(sig)
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null
  return { userId, version }
}

/** The signing key: its own secret when set, else derived from the service-role key (never the key itself). */
export function healthTokenKey(env: Record<string, string | undefined> = process.env): string | null {
  if (env.HEALTH_IMPORT_SECRET) return env.HEALTH_IMPORT_SECRET
  const service = env.SUPABASE_SERVICE_ROLE_KEY
  if (!service || service === 'e2e-disabled') return null
  return createHmac('sha256', service).update('blwb-health-import-v1').digest('base64url')
}
