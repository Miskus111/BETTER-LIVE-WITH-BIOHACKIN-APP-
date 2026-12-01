/**
 * Round trip of the Apple Health / Health Connect integration on the production build, without a phone:
 * starts a stand-in Supabase (PostgREST + Auth admin, in memory) on the e2e port, `next start` on the
 * `.next-test` build, then sends what an iOS Shortcut sends (units, decimal commas, h:mm sleep, two days),
 * re-sends a weight for the same day, tries a forged token and reads the day back through the export.
 * Run `npm run test:e2e` (or the build) first: `npm run check:health`.
 */
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'
import { makeHealthToken } from '../../src/lib/health/token'

const USER = '0b3f6a2e-1c4d-4e5f-8a9b-0c1d2e3f4a5b'
const KEY = 'roundtrip-key'
const APP = 'http://127.0.0.1:3300'
const FAKE = 'http://127.0.0.1:54399'

const fake = spawn('node', ['scripts/health-roundtrip/fake-supabase.mjs'], {
  env: { ...process.env, TEST_USER: USER },
  stdio: 'ignore',
})
const next = spawn('npx', ['next', 'start', '-p', '3300'], {
  env: {
    ...process.env,
    NEXT_DIST_DIR: '.next-test',
    HEALTH_IMPORT_SECRET: KEY,
    SUPABASE_SERVICE_ROLE_KEY: 'fake-service-key',
    NEXT_PUBLIC_SUPABASE_URL: FAKE,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'e2e-anon-key-not-a-real-project',
  },
  stdio: 'ignore',
})
const stop = () => {
  next.kill()
  fake.kill()
}

async function main() {
  for (let i = 0; i < 60; i++) {
    try {
      await fetch(`${APP}/login`)
      break
    } catch {
      await new Promise((r) => setTimeout(r, 500))
    }
  }
  const token = makeHealthToken(KEY, USER, 1)
  const post = (body: unknown, t = token) =>
    fetch(`${APP}/api/health/import`, {
      method: 'POST',
      headers: { authorization: `Bearer ${t}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })

  // "Test the connection" in Settings: no values, nothing stored, still a success
  const ping = await post({ ping: true })
  assert.equal(ping.status, 200)
  assert.deepEqual((await ping.json()).saved, { days: 0, recovery: 0, sleep: 0, weight: 0 })

  const r1 = await post({
    entries: [
      { date: '2026-11-30', steps: '6 210 kroků', weight: '81,6 kg' },
      {
        date: '2026-12-01',
        steps: '8 123 kroků',
        sleep: '7:30',
        resting_hr: '58 bpm',
        hrv: '44 ms',
        water: '1800 ml',
        weight: '81,2 kg',
      },
    ],
  })
  assert.equal(r1.status, 200)
  assert.deepEqual((await r1.json()).saved, { days: 2, recovery: 2, sleep: 1, weight: 2 })

  const r2 = await post({ date: '2026-12-01', weight_kg: 81.0 })
  assert.equal(r2.status, 200)
  assert.equal((await post({ steps: 1 }, `${token}x`)).status, 401)

  const ex = await fetch(`${APP}/api/health/export?date=2026-12-01`, {
    headers: { authorization: `Bearer ${token}` },
  })
  assert.equal(ex.status, 200)
  const day = await ex.json()
  assert.equal(day.water_ml, 1800)
  assert.equal(day.workouts[0].minutes, 52)
  assert.equal(day.nutrition.kcal, 650)

  const state = await (await fetch(`${FAKE}/__log`)).json()
  const rec = state.tables.recovery_logs.find((r: { logged_on: string }) => r.logged_on === '2026-12-01')
  assert.deepEqual(
    { steps: rec.steps, resting_hr: rec.resting_hr, hrv_ms: rec.hrv_ms, water_ml: rec.water_ml },
    { steps: 8123, resting_hr: 58, hrv_ms: 44, water_ml: 1800 },
  )
  assert.deepEqual(
    state.tables.sleep_logs.map((s: { night_of: string; duration_min: number }) => [
      s.night_of,
      s.duration_min,
    ]),
    [['2026-11-30', 450]],
  )
  // the second weigh-in for 1 Dec replaced the first
  assert.deepEqual(
    state.tables.body_measurements.map((m: { measured_at: string; weight_kg: number }) => [
      m.measured_at,
      m.weight_kg,
    ]),
    [
      ['2026-11-30', 81.6],
      ['2026-12-01', 81],
    ],
  )
  assert.equal(state.users[USER].app_metadata.health_token_v, 1)
  assert.ok(state.users[USER].app_metadata.health_last_import)
  console.log(
    '✓ Health round trip: import (units, h:mm, two days), same-day replace, forged token refused, export',
  )
}

main()
  .then(stop)
  .catch((e) => {
    stop()
    console.error('✗', e)
    process.exit(1)
  })
