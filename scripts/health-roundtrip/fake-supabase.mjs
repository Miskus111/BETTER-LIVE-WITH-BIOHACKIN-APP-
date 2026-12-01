// Minimal stand-in for Supabase (PostgREST + Auth admin) with an in-memory store, logging every request.
import http from 'node:http'
const USER = process.env.TEST_USER
const users = {
  [USER]: { id: USER, email: 't@example.test', app_metadata: { provider: 'email', health_token_v: 1 } },
}
const tables = {
  recovery_logs: [],
  sleep_logs: [],
  body_measurements: [],
  workouts: [],
  sport_sessions: [],
  food_logs: [],
}
tables.workouts.push({
  user_id: USER,
  name: 'Push',
  started_at: '2026-12-01T16:00:00Z',
  finished_at: '2026-12-01T16:52:00Z',
})
tables.food_logs.push({
  user_id: USER,
  logged_on: '2026-12-01',
  kcal: 650,
  protein_g: 48,
  carbs_g: 60,
  fat_g: 20,
  fiber_g: 9,
  created_at: 'x',
})
const log = []
const filt = (rows, q) =>
  rows.filter((r) =>
    [...q].every(([k, v]) => {
      if (['select', 'order', 'limit', 'on_conflict', 'offset'].includes(k)) return true
      const [op, ...rest] = v.split('.')
      const val = rest.join('.')
      if (op === 'eq') return String(r[k]) === val
      if (op === 'gte') return String(r[k]) >= val
      if (op === 'lt') return String(r[k]) < val
      if (op === 'not') return r[k] !== null && r[k] !== undefined
      return true
    }),
  )
http
  .createServer((req, res) => {
    let body = ''
    req.on('data', (c) => (body += c))
    req.on('end', () => {
      const u = new URL(req.url, 'http://x')
      log.push(`${req.method} ${u.pathname}${u.search}${body ? ' ' + body : ''}`)
      const send = (s, j) => {
        res.writeHead(s, { 'content-type': 'application/json' })
        res.end(JSON.stringify(j))
      }
      if (u.pathname === '/__log') return send(200, { log, tables, users })
      const m = /^\/auth\/v1\/admin\/users\/(.+)$/.exec(u.pathname)
      if (m) {
        const us = users[m[1]]
        if (!us) return send(404, { msg: 'User not found' })
        if (req.method === 'PUT') Object.assign(us, JSON.parse(body))
        return send(200, us)
      }
      const t = /^\/rest\/v1\/(\w+)$/.exec(u.pathname)?.[1]
      if (t === 'current_consents') return send(200, [{ granted: true }])
      if (!t || !tables[t]) return send(404, { message: 'no table ' + t })
      if (req.method === 'GET') return send(200, filt(tables[t], u.searchParams))
      if (req.method === 'POST') {
        const rows = [].concat(JSON.parse(body))
        const keys = u.searchParams.get('on_conflict')?.split(',')
        for (const r of rows) {
          const hit = keys && tables[t].find((x) => keys.every((k) => x[k] === r[k]))
          if (hit) Object.assign(hit, r)
          else tables[t].push({ id: `${t}-${tables[t].length + 1}`, ...r })
        }
        return send(201, [])
      }
      if (req.method === 'PATCH') {
        for (const r of filt(tables[t], u.searchParams)) Object.assign(r, JSON.parse(body))
        return send(204, null)
      }
      send(405, {})
    })
  })
  .listen(54399, () => console.log('fake supabase on 54399'))
