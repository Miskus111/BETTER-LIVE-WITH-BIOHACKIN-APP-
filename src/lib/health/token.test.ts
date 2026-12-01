import { describe, expect, it } from 'vitest'
import { healthTokenKey, makeHealthToken, readHealthToken } from './token'

const user = '0b3f6a2e-1c4d-4e5f-8a9b-0c1d2e3f4a5b'

describe('health import token', () => {
  it('reads back the user and version it was made for', () => {
    const t = makeHealthToken('k', user, 3)
    expect(t.startsWith(`blh.${user}.3.`)).toBe(true)
    expect(readHealthToken('k', t)).toEqual({ userId: user, version: 3 })
    expect(readHealthToken('k', ` ${t}\n`)).toEqual({ userId: user, version: 3 })
  })
  it('refuses another key, a changed version or user, and junk', () => {
    const t = makeHealthToken('k', user, 3)
    expect(readHealthToken('other', t)).toBeNull()
    expect(readHealthToken('k', t.replace('.3.', '.4.'))).toBeNull()
    expect(readHealthToken('k', t.replace(user, user.replace('0b3f', '1b3f')))).toBeNull()
    expect(readHealthToken('k', 'blh.x.1.y')).toBeNull()
    expect(readHealthToken('k', '')).toBeNull()
  })
})

describe('healthTokenKey', () => {
  it('prefers its own secret, derives one from the service key, and has none in tests', () => {
    expect(healthTokenKey({ HEALTH_IMPORT_SECRET: 's' })).toBe('s')
    const k = healthTokenKey({ SUPABASE_SERVICE_ROLE_KEY: 'service' })
    expect(k).toBeTruthy()
    expect(k).not.toContain('service')
    expect(healthTokenKey({ SUPABASE_SERVICE_ROLE_KEY: 'e2e-disabled' })).toBeNull()
    expect(healthTokenKey({})).toBeNull()
  })
})
