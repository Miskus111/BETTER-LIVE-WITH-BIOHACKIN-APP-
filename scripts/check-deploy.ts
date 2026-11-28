/**
 * Checks a deployed app from the outside — run it right after a Vercel deployment:
 *
 *   npm run check:deploy -- https://better-live-app.vercel.app [https://better-live-web.vercel.app]
 *
 * Read-only: only GET requests, no sign-in. The second address (the website) is optional; with it, the check also
 * confirms that public pages redirect there.
 */
const [appArg, webArg] = process.argv.slice(2)
if (!appArg) {
  console.error('usage: npm run check:deploy -- <app URL> [website URL]')
  process.exit(2)
}
const app = appArg.replace(/\/$/, '')
const web = webArg?.replace(/\/$/, '')

let failures = 0
const check = (ok: boolean, msg: string) => {
  console.log(`${ok ? '✓' : '✗'} ${msg}`)
  if (!ok) failures++
}
const get = (path: string, redirect: RequestRedirect = 'manual') => fetch(app + path, { redirect })

async function main() {
  const login = await get('/login', 'follow')
  const html = await login.text()
  check(login.status === 200, `/login answers 200 (got ${login.status})`)
  check(
    !/<h1[^>]*>(Supabase zatím není připojený|Supabase isn(?:'|&#x27;|&#39;|’)t connected yet)<\/h1>/.test(
      html,
    ),
    'Supabase is configured (no setup screen)',
  )

  const csp = login.headers.get('content-security-policy') ?? ''
  check(csp.includes("default-src 'self'"), 'Content-Security-Policy is sent')
  check(login.headers.get('x-frame-options') === 'DENY', 'X-Frame-Options: DENY')

  const today = await get('/today')
  check([302, 303, 307, 308].includes(today.status), `/today without sign-in redirects (got ${today.status})`)
  check((today.headers.get('location') ?? '').includes('/login'), '… to /login')

  const robots = await (await get('/robots.txt', 'follow')).text()
  check(/Disallow:\s*\/\s*$/m.test(robots), 'robots.txt keeps the private app out of search engines')

  const manifest = await get('/manifest.webmanifest', 'follow')
  check(manifest.ok, 'web manifest is served')
  const apple = html.match(/<link rel="apple-touch-icon"[^>]*href="([^"]+)"/)?.[1]?.replace(/&amp;/g, '&')
  check(!!apple, 'apple-touch-icon is linked')
  if (apple) check((await get(apple, 'follow')).headers.get('content-type') === 'image/png', '… and is a PNG')

  const preview = await get('/preview/today')
  check(
    preview.status === 404,
    `test-only /preview pages are off (got ${preview.status}) — ENABLE_PREVIEW must not be set`,
  )

  const food = await get('/food/broccoli')
  const to = food.headers.get('location') ?? ''
  check([302, 307, 308].includes(food.status), `public pages redirect to the website (got ${food.status})`)
  if (web) check(to.startsWith(web), `… to ${web} (got ${to || 'nothing'}) — set NEXT_PUBLIC_WEB_URL`)

  console.log(failures ? `\n✗ ${failures} check(s) failed` : '\n✓ the deployed app looks right')
  process.exit(failures ? 1 : 0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
