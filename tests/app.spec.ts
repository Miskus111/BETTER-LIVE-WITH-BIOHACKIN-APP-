import { expect, test } from '@playwright/test'

/** Signed-in screens rendered through the test-only /preview route (ENABLE_PREVIEW=1). */

test('workout can be logged offline and is queued for sync', async ({ page, context }) => {
  await page.goto('/preview/train')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByTestId('start-workout').click()
  await expect(page).toHaveURL(/\/preview\/session/)

  await page.getByTestId('add-exercise').click()
  await page.getByTestId('exercise-search').fill('bench press')
  await page.getByTestId('pick-barbell-bench-press').click()
  const ex = page.getByTestId('exercise-barbell-bench-press')
  await ex.getByLabel('kg').first().fill('80')
  await ex
    .getByLabel(/Opak|Reps/)
    .first()
    .fill('8')

  await context.setOffline(true)
  await ex.getByTestId('set-done').first().click()
  await expect(page.getByRole('timer')).toBeVisible() // rest timer started
  await expect(ex).toContainText(/1RM/) // e1RM shown

  await page.getByTestId('finish-workout').click()
  await expect(page.getByTestId('saved-offline')).toContainText('1')
  const queued = await page.evaluate(
    () => JSON.parse(localStorage.getItem('blwb-session-v1') ?? '{}').state.queue,
  )
  expect(queued).toHaveLength(1)
  expect(queued[0].exercises[0].sets[0]).toMatchObject({ weightKg: 80, reps: 8, done: true })
  await context.setOffline(false)
  await page.getByRole('link', { name: /Zpět na trénink|Back to training/ }).click()
  await expect(page).toHaveURL(/\/preview\/train$/)
})

test('pain history chart loads after the page (lazy) and draws the reports', async ({ page }) => {
  await page.goto('/preview/pain-chart')
  await expect(page.locator('.recharts-line-curve')).toBeVisible()
})

test('pain map shows whether pain in an area is getting better or worse', async ({ page }) => {
  await page.goto('/preview/pain-map')
  await expect(page.getByTestId('trend-knee')).toContainText('↓ 2,7')
  await expect(page.getByTestId('trend-knee')).toContainText('zlepšení o 2,7 bodu')
  await expect(page.getByTestId('trend-lower_back')).toContainText('↑ 2')
  // a change under 1 point is noise, not a trend
  await expect(page.getByTestId('trend-neck')).toHaveCount(0)
})

test('pain map red flags block the exercise plan', async ({ page }) => {
  await page.goto('/preview/pain-lower-back')
  await page.getByTestId('pain-next').click()
  const flags = page.getByTestId('red-flags')
  for (const b of await flags.locator('[data-testid$="-no"]').all()) await b.click()
  await page.getByTestId('flag-saddle_numbness-yes').click()
  await page.getByTestId('flags-next').click()
  await expect(page.getByTestId('gate-emergency')).toBeVisible()
  await expect(page.getByTestId('pain-plan')).toHaveCount(0)
  // the report can't be stored in the preview (no signed-in user / database): the warning must stay on screen
  await page.waitForTimeout(1500)
  await expect(page.getByTestId('gate-emergency')).toBeVisible()
  // …and says honestly that it wasn't stored
  await expect(page.getByTestId('pain-save-failed')).toBeVisible()
})

test('pain map without red flags shows education and a plan', async ({ page }) => {
  await page.goto('/preview/pain-lower-back')
  await page.getByTestId('pain-next').click()
  for (const b of await page.getByTestId('red-flags').locator('[data-testid$="-no"]').all()) await b.click()
  await page.getByTestId('flags-next').click()
  await page.getByTestId('questions-next').click()
  await expect(page.getByTestId('pain-plan')).toBeVisible()
})

test('supplement stack flags upper limits and medication interactions', async ({ page }) => {
  await page.goto('/preview/stack')
  await expect(page.getByText(/125 µg/).first()).toBeVisible()
  await expect(page.getByText(/horní bezpečný limit|upper safe limit/).first()).toBeVisible()
  await expect(page.getByText(/lékařem|doctor/).first()).toBeVisible()
})

test('food diary shows targets and logged meals', async ({ page }) => {
  await page.goto('/preview/eat')
  await expect(page.getByTestId('eat-targets')).toBeVisible()
  await expect(page.getByTestId('meal-breakfast')).toContainText(/Ovesné vločky|Oats/)
  // a 7-day average under the daily targets (today left out)
  await expect(page.getByTestId('eat-week')).toContainText('5 dní se záznamem')
})

test('food diary warns about foods that clash with the profile (allergy, diet)', async ({ page }) => {
  // the preview profile is vegetarian with a nut allergy
  await page.goto('/preview/eat')
  await page
    .getByTestId('meal-snack')
    .getByRole('button', { name: /Přidat|Add/ })
    .click()
  await page.getByTestId('meal-snack').getByRole('textbox').first().fill('mandle')
  await expect(page.getByTestId('diary-conflict').first()).toContainText('Ořechy')
  await page.getByTestId('meal-snack').getByRole('textbox').first().fill('hovězí')
  await expect(page.getByTestId('diary-conflict').first()).toContainText(/vegetarián/i)
})

test('food diary says when nothing matches and offers a typo fix', async ({ page }) => {
  await page.goto('/preview/eat')
  await page
    .getByTestId('meal-snack')
    .getByRole('button', { name: /Přidat|Add/ })
    .click()
  const box = page.getByTestId('meal-snack').getByRole('textbox').first()
  await box.fill('jogrt')
  await expect(page.getByTestId('diary-no-food')).toContainText('Nic jsme nenašli')
  await page.getByRole('button', { name: 'Mysleli jste „jogurt“?' }).click()
  await expect(box).toHaveValue('jogurt')
  await expect(page.getByTestId('diary-no-food')).toHaveCount(0)
})

test('food diary offers the foods you often eat at that meal', async ({ page }) => {
  await page.goto('/preview/eat')
  await page
    .getByTestId('meal-snack')
    .getByRole('button', { name: /Přidat|Add/ })
    .click()
  const recent = page.getByTestId('diary-recent')
  // the apple was a snack twice (last time 180 g), the yogurt once at breakfast
  await expect(recent.getByRole('button').first()).toHaveText('Jablko · 180 g')
  await expect(recent.getByRole('button')).toHaveCount(2)
  await page.getByTestId('meal-snack').getByRole('textbox').first().fill('ban')
  await expect(recent).toHaveCount(0)
})

test('food diary: a mistyped portion says what is wrong instead of doing nothing', async ({ page }) => {
  let inserts = 0
  await page.route('**/rest/v1/food_logs**', (route) => {
    if (route.request().method() === 'POST') inserts++
    return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' })
  })
  await page.goto('/preview/eat')
  const meal = page.getByTestId('meal-snack')
  await meal.getByRole('button', { name: /Přidat|Add/ }).click()
  const grams = meal.getByRole('textbox', { name: 'Gramy' })
  await expect(grams).toHaveAttribute('placeholder', 'porce g')
  await grams.fill('0')
  await expect(grams).toHaveAttribute('aria-invalid', 'true')
  await page.getByTestId('diary-recent').getByRole('button').first().click()
  await expect(meal.getByText('Zadejte gramy jako číslo od 0,1 do 5000.')).toBeVisible()
  expect(inserts).toBe(0)
  // fixing the number clears the message
  await grams.fill('150')
  await expect(meal.getByText('Zadejte gramy')).toHaveCount(0)
})

test('food diary tells you when deleting an entry fails (no silent failure)', async ({ page }) => {
  // the database is answered here (never the real project): the delete fails
  await page.route('**/rest/v1/food_logs**', (route) =>
    route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"down"}' }),
  )
  await page.goto('/preview/eat')
  await page.getByRole('button', { name: 'Smazat', exact: true }).first().click()
  await expect(page.getByRole('alert').filter({ hasText: 'Záznam se nepodařilo smazat' })).toBeVisible()
  await expect(page.getByTestId('diary-undo')).toHaveCount(0)
})

test('food diary: a deleted entry can be put back with the same values', async ({ page }) => {
  // the database is answered here (never the real project)
  const calls: { method: string; body: unknown }[] = []
  await page.route('**/rest/v1/food_logs**', (route) => {
    const req = route.request()
    calls.push({ method: req.method(), body: req.postDataJSON?.() ?? null })
    return route.fulfill({ status: req.method() === 'POST' ? 201 : 204, body: '' })
  })
  await page.goto('/preview/eat')
  await page.getByRole('button', { name: 'Smazat', exact: true }).first().click()
  const bar = page.getByTestId('diary-undo')
  await expect(bar).toContainText('Smazáno: Ovesné vločky')
  await bar.getByRole('button', { name: 'Vrátit' }).click()
  await expect(bar).toHaveCount(0)
  expect(calls.map((c) => c.method)).toEqual(['DELETE', 'POST'])
  expect(calls[1].body).toMatchObject({
    meal: 'breakfast',
    title: 'Ovesné vločky|oats',
    logged_on: '2026-11-16',
  })
})

test('supplement stack tells you when ticking a dose or removing fails', async ({ page }) => {
  // the database is answered here (never the real project): every write fails
  await page.route('**/rest/v1/{supplement_logs,user_supplements}**', (route) =>
    route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"down"}' }),
  )
  await page.goto('/preview/stack')
  await page
    .getByRole('button', { name: /Užito|Taken/ })
    .first()
    .click()
  await expect(page.getByTestId('stack-error')).toContainText('Doplněk se nepodařilo uložit')
})

test('supplement stack: removing asks first, and cancelling changes nothing', async ({ page }) => {
  let writes = 0
  await page.route('**/rest/v1/user_supplements**', (route) => {
    writes++
    return route.fulfill({ status: 204, body: '' })
  })
  await page.goto('/preview/stack')
  page.once('dialog', (d) => d.dismiss())
  await page.getByRole('button', { name: 'Odebrat', exact: true }).first().click()
  expect(writes).toBe(0)
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Odebrat', exact: true }).first().click()
  await expect.poll(() => writes).toBe(1)
})

test('body tab: own data stays in the app, the body map opens on the website', async ({ page }) => {
  await page.goto('/preview/body')
  await expect(page.getByTestId('weight-link')).toHaveAttribute('href', '/body/weight')
  await expect(page.getByTestId('photos-link')).toHaveAttribute('href', '/body/photos')
  await expect(page.getByTestId('body-map-link')).toHaveAttribute('href', /^https:\/\/[^/]+\/$/)
  await expect(page.getByTestId('body-map-link')).toContainText('Mapa těla')
  // the weight card leads with the trend weight and a sparkline, the photo card with the count
  await expect(page.getByTestId('body-weight')).toContainText(/^\d{2},\d\s*kg$/)
  await expect(page.getByTestId('body-spark')).toBeVisible()
  await expect(page.getByTestId('body-photos')).toHaveText('2')
})

test('history: workout cards with time, volume, sets and the records they hold', async ({ page }) => {
  await page.goto('/preview/history')
  await expect(page.getByTestId('history-week')).toContainText(/2\s?370/)
  // 12 workouts: the 10 badge is earned and 25 is next; no records yet; 400 weigh-ins earn them all
  await expect(page.getByTestId('milestone-workouts')).toContainText('12')
  await expect(page.getByTestId('milestone-workouts')).toContainText('odznak 10 · další 25')
  await expect(page.getByTestId('milestone-records')).toContainText('první odznak je na dosah')
  await expect(page.getByTestId('milestone-weighIns')).toContainText('všechny odznaky získány')
  const cards = page.getByTestId('history-workout')
  await expect(cards).toHaveCount(3)
  // Tah: 70×8 + 75×6 + 0×10 = 1010 kg in 60 min, 3 sets, and it still holds the row record
  await expect(cards.first()).toContainText('60 min')
  await expect(cards.first()).toContainText(/1\s?010 kg/)
  await expect(cards.first()).toContainText('3 série')
  await expect(cards.first().getByTestId('history-records')).toHaveText('1 rekord')
  // an unfinished workout has no duration
  await expect(cards.nth(1)).not.toContainText('min')
  await expect(page.getByTestId('history-prs').getByRole('link').first()).toHaveAttribute(
    'href',
    /\/train\/exercises\//,
  )
})

test('health connection: steps for iPhone and Android, the import address, and a file import', async ({
  page,
}) => {
  await page.goto('/preview/health')
  const box = page.getByTestId('health-connect')
  await expect(page.getByTestId('health-status')).toHaveText('Nepropojeno')
  await expect(page.getByTestId('health-endpoint')).toHaveText(/^POST http:\/\/[^/]+\/api\/health\/import$/)
  await expect(page.getByTestId('health-ios')).toContainText('Zkratky')
  // the tabs announce what they control
  await expect(page.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'health-tab-ios-btn')
  await expect(page.getByRole('tab', { selected: true })).toHaveAttribute('aria-controls', 'health-panel-ios')
  await expect(page.getByTestId('health-export-endpoint')).toHaveText(
    /^GET http:\/\/[^/]+\/api\/health\/export\?date=/,
  )
  await page.getByTestId('health-tab-android').click()
  await expect(page.getByTestId('health-android')).toContainText('Health Connect')
  // the preview server has no signing key: creating a key says so instead of failing silently
  await page.getByTestId('health-create-token').click()
  await expect(page.getByTestId('health-msg')).toBeVisible()
  await expect(page.getByTestId('health-token')).toHaveCount(0)
  // a file without usable days is refused in the browser before anything is sent
  await page.getByTestId('health-tab-file').click()
  await page.getByTestId('health-file-input').setInputFiles({
    name: 'zdravi.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('date;steps\n'),
  })
  await expect(page.getByTestId('health-msg')).toContainText('použitelné dny')
  await expect(box).toBeVisible()
})

test('recovery: 30 days of sleep, steps, heart rate, HRV and water with weekly averages', async ({
  page,
}) => {
  await page.goto('/preview/recovery')
  for (const k of ['sleep', 'steps', 'resting_hr', 'hrv', 'water'])
    await expect(page.getByTestId(`recovery-${k}`)).toBeVisible()
  await expect(page.getByTestId('recovery-sleep')).toContainText(/\d,\d\s*h/)
  await expect(page.getByTestId('recovery-connect')).toHaveAttribute('href', '/settings#health')
  await page.goto('/preview/recovery-empty')
  await expect(page.getByTestId('recovery-empty')).toBeVisible()
  await expect(page.getByTestId('recovery-connect')).toHaveCount(0)
  await page.goto('/preview/body')
  await expect(page.getByTestId('recovery-link')).toHaveAttribute('href', '/body/recovery')
})

test('Today: the setup card offers install and Health, and stays closed once closed', async ({ page }) => {
  await page.goto('/preview/today')
  await page.evaluate(() => localStorage.removeItem('blwb-setup-dismissed-v1'))
  await page.reload()
  const card = page.getByTestId('setup-card')
  await expect(card).toBeVisible()
  await expect(page.getByTestId('setup-install-hint')).toBeVisible()
  await expect(page.getByTestId('setup-health-link')).toHaveAttribute('href', '/settings#health')
  await page.getByTestId('setup-close').click()
  await expect(card).toHaveCount(0)
  await page.reload()
  await expect(page.getByTestId('today-rings')).toBeVisible()
  await expect(page.getByTestId('setup-card')).toHaveCount(0)
})

test('30-day report: weight, training, recovery, labs out of range and supplements; share text', async ({
  page,
}) => {
  await page.goto('/preview/report')
  await expect(page.getByTestId('report-training')).toContainText(
    '1 posilovací trénink, 1 sport, celkem 100 min',
  )
  await expect(page.getByTestId('report-labs')).toContainText('nízká')
  await expect(page.getByTestId('report-supplements')).toContainText('Vitamín D3')
  await expect(page.getByTestId('report-recovery')).toContainText('Spánek')
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined }))
  await page.getByTestId('share').click()
  const text = await page.evaluate(() => navigator.clipboard.readText())
  expect(text).toMatch(/^Zpráva za 30 dní — Jana/)
  expect(text).toContain('Užívané doplňky: Omega-3')
  // printing hides the app chrome and the buttons
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByTestId('print')).toBeHidden()
  await page.goto('/preview/body')
  await expect(page.getByTestId('report-link')).toHaveAttribute('href', '/body/report')
})

test('barcode: a typed code is looked up in Open Food Facts and the eaten grams go to the diary', async ({
  page,
}) => {
  await page.route('https://world.openfoodfacts.org/api/v2/product/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: route.request().url().includes('4006381333931')
        ? JSON.stringify({
            status: 1,
            product: {
              product_name: 'Jogurt bílý',
              brands: 'Olma',
              serving_quantity: 150,
              nutriments: {
                'energy-kcal_100g': 61,
                proteins_100g: 3.5,
                fat_100g: 3,
                carbohydrates_100g: 4.7,
              },
            },
          })
        : JSON.stringify({ status: 0 }),
    }),
  )
  const inserts: unknown[] = []
  await page.route('**/rest/v1/food_logs**', (route) => {
    if (route.request().method() === 'POST') inserts.push(route.request().postDataJSON())
    return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' })
  })
  await page.goto('/preview/eat')
  await page.getByTestId('scan-open').click()
  // a wrong check digit is refused before anything is asked
  await page.getByTestId('scan-code').fill('4006381333932')
  await page.getByTestId('scan-lookup').click()
  await expect(page.getByTestId('scan-msg')).toContainText('není platný')
  // a valid code that the database doesn't know
  await page.getByTestId('scan-code').fill('96385074')
  await page.getByTestId('scan-lookup').click()
  await expect(page.getByTestId('scan-msg')).toContainText('Open Food Facts')
  await page.getByTestId('scan-code').fill('4006381333931')
  await page.getByTestId('scan-lookup').click()
  await expect(page.getByTestId('scan-food')).toContainText('Jogurt bílý')
  await expect(page.getByTestId('scan-grams')).toHaveValue('150')
  await page.getByTestId('scan-add').click()
  await expect(page.getByTestId('scan-msg')).toContainText('Přidáno: Jogurt bílý')
  expect(inserts[0]).toMatchObject({ title: 'Jogurt bílý (Olma)', grams: 150, kcal: 92, protein_g: 5.3 })
})

test('health connection: once connected, Settings shows when data last arrived', async ({ page }) => {
  await page.goto('/preview/health-on')
  await expect(page.getByTestId('health-status')).toHaveText('Propojení zapnuto')
  await expect(page.getByTestId('health-last')).toHaveText('Poslední data ze Zdraví: 1. 12. 21:30 (3 dny)')
  await expect(page.getByTestId('health-revoke')).toBeVisible()
})

test('health export endpoint refuses requests without a key', async ({ request }) => {
  const res = await request.get('/api/health/export')
  expect([401, 503]).toContain(res.status())
  expect(await res.json()).toMatchObject({ ok: false })
})

test('Apple Health export: the zip from the Health app is read in the browser and only days go on', async ({
  page,
}) => {
  const { deflateRawSync } = await import('node:zlib')
  const zip = (name: string, content: string) => {
    const data = Buffer.from(content)
    const comp = deflateRawSync(data)
    const n = Buffer.from(name)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(8, 8)
    local.writeUInt32LE(comp.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(n.length, 26)
    const cen = Buffer.alloc(46)
    cen.writeUInt32LE(0x02014b50, 0)
    cen.writeUInt16LE(8, 10)
    cen.writeUInt32LE(comp.length, 20)
    cen.writeUInt32LE(data.length, 24)
    cen.writeUInt16LE(n.length, 28)
    const end = Buffer.alloc(22)
    end.writeUInt32LE(0x06054b50, 0)
    end.writeUInt16LE(1, 8)
    end.writeUInt16LE(1, 10)
    end.writeUInt32LE(cen.length + n.length, 12)
    end.writeUInt32LE(local.length + n.length + comp.length, 16)
    return Buffer.concat([local, n, comp, cen, n, end])
  }
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' })
  const xml = `<HealthData><Record type="HKQuantityTypeIdentifierStepCount" sourceName="iPhone" unit="count" startDate="${today} 08:00:00 +0100" endDate="${today} 09:00:00 +0100" value="4321"/></HealthData>`
  const calls: unknown[] = []
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/preview/health')) calls.push(r.postData())
  })
  await page.goto('/preview/health')
  const input = page.getByTestId('apple-export-input')
  // not an export at all
  await input.setInputFiles({ name: 'foto.zip', mimeType: 'application/zip', buffer: zip('foto.jpg', 'x') })
  await expect(page.getByTestId('apple-export-msg')).toContainText('není export ze Zdraví')
  // an export without recent data
  await input.setInputFiles({
    name: 'export.zip',
    mimeType: 'application/zip',
    buffer: zip('apple_health_export/export.xml', '<HealthData></HealthData>'),
  })
  await expect(page.getByTestId('apple-export-msg')).toContainText('žádné kroky')
  // a real-looking export: read and summed in the browser, then only the day is sent (the preview has no
  // signed-in user, so saving itself is refused there)
  await input.setInputFiles({
    name: 'export.zip',
    mimeType: 'application/zip',
    buffer: zip('apple_health_export/export.xml', xml),
  })
  await expect(page.getByTestId('apple-export-msg')).toBeVisible()
  await expect.poll(() => calls.length).toBeGreaterThan(0)
  const sent = String(calls.at(-1))
  expect(sent).toContain('4321')
  expect(sent).toContain(today)
  expect(sent).not.toContain('HKQuantityTypeIdentifierStepCount')
})

test('health import endpoint refuses requests without a key', async ({ request }) => {
  const res = await request.post('/api/health/import', { data: { steps: 1000 } })
  // the e2e server has no signing key (503); with one, a missing token is 401 — never 200
  expect([401, 503]).toContain(res.status())
  expect(await res.json()).toMatchObject({ ok: false })
})

test('body tab without data invites the first weigh-in and photo', async ({ page }) => {
  await page.goto('/preview/body-empty')
  await expect(page.getByTestId('weight-link')).toContainText('Zapsat váhu')
  await expect(page.getByTestId('photos-link')).toContainText('Přidat fotku')
  await expect(page.getByTestId('body-spark')).toHaveCount(0)
})

test.describe('abroad (browser in New York time)', () => {
  test.use({ timezoneId: 'America/New_York' })

  test("un-ticking today's dose deletes from midnight Prague time, also just after midnight", async ({
    page,
  }) => {
    // 00:30 on 24 Nov in Prague is still 23 Nov in UTC; device midnight would miss or over-reach
    await page.clock.setFixedTime(new Date('2026-11-23T23:30:00Z'))
    const deletes: string[] = []
    await page.route('**/rest/v1/supplement_logs**', (route) => {
      if (route.request().method() === 'DELETE') deletes.push(decodeURIComponent(route.request().url()))
      return route.fulfill({ status: 204, body: '' })
    })
    await page.goto('/preview/stack')
    await page
      .getByRole('button', { name: /Užito|Taken/, pressed: true })
      .first()
      .click()
    await expect.poll(() => deletes.length).toBe(1)
    expect(deletes[0]).toContain('taken_at=gte.2026-11-23T23:00:00.000Z')
  })
})

test('food diary: "same as yesterday" logs yesterday\'s foods of an empty meal in the same amounts', async ({
  page,
}) => {
  // the database is answered here (never the real project)
  const inserts: unknown[] = []
  await page.route('**/rest/v1/food_logs**', (route) => {
    if (route.request().method() === 'POST') inserts.push(route.request().postDataJSON())
    return route.fulfill({ status: 201, body: '' })
  })
  await page.goto('/preview/eat')
  // today's snack is empty; yesterday (15 Nov) an apple of 180 g was a snack
  const button = page.getByTestId('same-as-yesterday-snack')
  await expect(button).toHaveText(/Jako včera \(1\)/)
  await expect(page.getByTestId('same-as-yesterday-breakfast')).toHaveCount(0) // breakfast already has entries
  await button.click()
  await expect.poll(() => inserts.length).toBe(1)
  expect(inserts[0]).toEqual([
    expect.objectContaining({ meal: 'snack', title: 'Jablko|apple', grams: 180, logged_on: '2026-11-16' }),
  ])
})

test('workout logger: typing key by key keeps decimals and refuses values the database would reject', async ({
  page,
}) => {
  await page.goto('/preview/train')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByTestId('start-workout').click()
  await page.getByTestId('add-exercise').click()
  await page.getByTestId('exercise-search').fill('bench press')
  await page.getByTestId('pick-barbell-bench-press').click()
  const ex = page.getByTestId('exercise-barbell-bench-press')
  const weight = ex.getByLabel('kg').first()
  const reps = ex.getByLabel(/Opak|Reps/).first()
  // "22,5" typed key by key used to become 225 kg: the comma vanished after "22"
  await weight.pressSequentially('22,5')
  await expect(weight).toHaveValue('22,5')
  await reps.pressSequentially('-5') // not a valid count: nothing is stored
  await reps.blur()
  // shown back the Czech way, as typed
  await expect(weight).toHaveValue('22,5')
  await expect(reps).toHaveValue('')
  const sets = await page.evaluate(
    () => JSON.parse(localStorage.getItem('blwb-session-v1') ?? '{}').state.active.exercises[0].sets[0],
  )
  expect(sets).toMatchObject({ weightKg: 22.5, reps: null })
})

test('workout logger: a set that beats the all-time record gets a trophy, right when it is done', async ({
  page,
}) => {
  // the database is answered here (never the real project): best bench press so far 100 kg
  await page.route('**/rest/v1/personal_records**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        { kind: 'max_weight', value: 100, exercises: { slug: 'barbell-bench-press' } },
        { kind: 'e1rm', value: 110, exercises: { slug: 'barbell-bench-press' } },
      ]),
    }),
  )
  await page.goto('/preview/train')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByTestId('start-workout').click()
  await page.getByTestId('add-exercise').click()
  await page.getByTestId('exercise-search').fill('bench press')
  await page.getByTestId('pick-barbell-bench-press').click()
  const ex = page.getByTestId('exercise-barbell-bench-press')
  await ex.getByLabel('kg').first().fill('90')
  await ex
    .getByLabel(/Opak|Reps/)
    .first()
    .fill('5')
  await ex.getByTestId('set-done').first().click()
  await expect(ex.getByTestId('set-record')).toHaveCount(0)
  await ex.getByRole('button', { name: /Přidat sérii|Add set/ }).click()
  await ex.getByLabel('kg').nth(1).fill('102,5')
  await ex
    .getByLabel(/Opak|Reps/)
    .nth(1)
    .fill('1')
  await ex.getByTestId('set-done').nth(1).click()
  await expect(ex.getByTestId('set-record')).toHaveCount(1)
  await expect(ex.getByTestId('set-record')).toHaveText('Nový osobní rekord')
})

test('workout logger: removing an exercise with finished sets asks first', async ({ page }) => {
  await page.goto('/preview/train')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByTestId('start-workout').click()
  await page.getByTestId('add-exercise').click()
  await page.getByTestId('exercise-search').fill('bench press')
  await page.getByTestId('pick-barbell-bench-press').click()
  const ex = page.getByTestId('exercise-barbell-bench-press')
  await ex.getByLabel('kg').first().fill('60')
  await ex
    .getByLabel(/Opak|Reps/)
    .first()
    .fill('5')
  await ex.getByRole('button', { name: 'Hotovo' }).first().click()
  page.once('dialog', (d) => d.dismiss())
  await ex.getByRole('button', { name: 'Odebrat', exact: true }).click()
  await expect(ex).toBeVisible()
  page.once('dialog', (d) => d.accept())
  await ex.getByRole('button', { name: 'Odebrat', exact: true }).click()
  await expect(ex).toHaveCount(0)
})

test('mobility routine: at the end, pain during the exercises gives traffic-light advice', async ({
  page,
}) => {
  await page.goto('/preview/routine')
  const next = page.getByTestId('routine-next')
  while (await next.isVisible()) await next.click()
  const pain = page.getByTestId('routine-pain')
  await pain.getByRole('button', { name: '2', exact: true }).click()
  await expect(page.getByTestId('routine-advice')).toContainText('Do 3/10 je to v pořádku')
  await pain.getByRole('button', { name: '5', exact: true }).click()
  await expect(page.getByTestId('routine-advice')).toContainText('Při 4–5/10 zůstaňte zatím u stejné rutiny')
  await pain.getByRole('button', { name: '7', exact: true }).click()
  await expect(page.getByTestId('routine-advice')).toContainText('příště uberte')
})

test('mobility routine player steps through exercises', async ({ page }) => {
  await page.goto('/preview/routine')
  await page.getByTestId('routine-next').click()
  await page.getByTestId('routine-next').click()
  await expect(page.locator('h2').first()).toBeVisible()
})

test('labs: pasted results are parsed on-device and must be reviewed before saving', async ({ page }) => {
  await page.goto('/preview/labs')
  await expect(page.getByTestId('lab-vitd')).toBeVisible()
  await page.getByRole('tab', { name: /Vložit text|Paste text/ }).click()
  await page
    .getByTestId('labs-text')
    .fill('S-Glukóza 6,1 mmol/l 3,9 - 5,6\nFeritin 12 ug/l 30 - 300\nNěco jiného bez čísla')
  await page.getByTestId('labs-parse').click()
  const review = page.getByTestId('labs-review')
  await expect(review).toBeVisible()
  await expect(review.locator('tbody tr')).toHaveCount(2)
  await expect(review).toContainText(/vysoké|high/)
  await expect(review).toContainText(/nízké|low/)
})

test('labs: an emptied value is not saved as 0 and not dropped silently', async ({ page }) => {
  await page.goto('/preview/labs')
  await page.getByRole('tab', { name: /Vložit text|Paste text/ }).click()
  await page.getByTestId('labs-text').fill('S-Glukóza 6,1 mmol/l 3,9 - 5,6\nFeritin 12 ug/l 30 - 300')
  await page.getByTestId('labs-parse').click()
  const review = page.getByTestId('labs-review')
  const value = review.getByRole('textbox', { name: 'Hodnota' }).first()
  await value.fill('')
  await expect(value).toHaveAttribute('aria-invalid', 'true')
  await page.getByTestId('labs-confirm').click()
  await expect(page.getByRole('alert').filter({ hasText: 'Zkontrolujte hodnotu' })).toContainText('Glukóza')
  await expect(review).toBeVisible()
})

test('coach: emergency messages get a fixed safety reply', async ({ page }) => {
  await page.goto('/preview/coach')
  await page.getByTestId('coach-input').fill('Mám silnou bolest na hrudi při běhu')
  await page.getByTestId('coach-input').press('Enter')
  await expect(page.getByTestId('msg-assistant')).toContainText('112')
})

test('PWA: manifest, icons and offline page are served', async ({ request, page }) => {
  const m = await (await request.get('/manifest.webmanifest')).json()
  expect(m.short_name).toBe('BLWB')
  expect(m.start_url).toBe('/today')
  const icon = await request.get('/pwa-icon/192')
  expect(icon.headers()['content-type']).toContain('image/png')
  expect((await request.get('/sw.js')).ok()).toBe(true)
  await page.goto('/offline')
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/offline/i)
})

test('looks: habits can be ticked off and survive a reload', async ({ page }) => {
  await page.goto('/preview/looks')
  await page.evaluate(() => localStorage.removeItem('blwb-looks-v1'))
  await page.reload()
  const habit = page.getByTestId('habit-spanek')
  await habit.click()
  await expect(habit).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(page.getByTestId('habit-spanek')).toHaveAttribute('aria-pressed', 'true')
})

test('progress: weekly volume and strength charts render with a table view', async ({ page }) => {
  await page.goto('/preview/progress')
  await expect(page.getByTestId('volume-chart').locator('.recharts-bar-rectangle').first()).toBeVisible()
  await expect(page.getByTestId('strength-chart').locator('.recharts-line-curve')).toBeVisible()
  await page.getByText('Zobrazit jako tabulku').first().click()
  await expect(page.locator('table').first()).toContainText('kg')
})

test('weight: trend chart, stats and entries render from weigh-ins', async ({ page }) => {
  await page.goto('/preview/weight')
  await expect(page.getByTestId('weight-chart').locator('.recharts-line-curve')).toBeVisible()
  await expect(page.getByTestId('waist-chart')).toBeVisible()
  await expect(page.getByText('Aktuálně (trend)')).toBeVisible()
  await page.getByRole('button', { name: '30 dní' }).click()
  await expect(page.getByRole('button', { name: '30 dní' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('tbody tr').first()).toContainText('kg')
})

test('weight: waist-to-height from the latest waist measurement and the height, with the NICE limit', async ({
  page,
}) => {
  await page.goto('/preview/weight')
  const w = page.getByTestId('whtr')
  // newest waist 87.25 cm, height 175 cm → 0.4986, shown and rated as 0.50
  await expect(w).toContainText('0,50')
  await expect(w).toContainText('zvýšené riziko')
  await expect(w).toContainText('do 87 cm')
  await expect(w.getByRole('link', { name: 'Co to znamená →' })).toHaveAttribute(
    'href',
    /\/jak-funguje-telo\/bmi-a-pas$/,
  )
})

test('weight: an implausible value names its field, also one hidden under more measures', async ({
  page,
}) => {
  await page.goto('/preview/weight')
  const form = page.getByTestId('weight-form')
  await form.getByTestId('weight-input').fill('7O')
  await form.getByRole('button', { name: 'Uložit' }).click()
  await expect(form.getByRole('status')).toHaveText('Zkontrolujte: Váha (rozsah 25–350).')
  await expect(form.getByTestId('weight-input')).toBeFocused()
  await form.getByTestId('weight-input').fill('70')
  await page.getByRole('button', { name: 'Další obvody' }).click()
  await form.getByLabel('Paže').fill('800')
  // collapsing keeps the typed value (it used to be dropped silently)
  await page.getByRole('button', { name: 'Další obvody' }).click()
  await expect(form.getByLabel('Paže')).toBeHidden()
  await form.getByRole('button', { name: 'Uložit' }).click()
  await expect(form.getByRole('status')).toHaveText('Zkontrolujte: Paže (rozsah 10–80).')
  await expect(form.getByLabel('Paže')).toHaveAttribute('aria-invalid', 'true')
})

test('weight: deleting an entry asks first and says when it failed', async ({ page }) => {
  await page.goto('/preview/weight')
  const del = page.getByRole('button', { name: /^Smazat / }).first()
  // cancelling the question deletes nothing
  page.once('dialog', (d) => d.dismiss())
  await del.click()
  await expect(page.getByTestId('weight-delete-error')).toHaveCount(0)
  // the preview has no signed-in user, so the delete fails: it must say so
  page.once('dialog', (d) => d.accept())
  await del.click()
  await expect(page.getByTestId('weight-delete-error')).toHaveText(
    'Záznam se nepodařilo smazat. Zkuste to prosím znovu.',
  )
})

test('photos: filter by pose and compare two photos side by side or with a slider', async ({ page }) => {
  await page.goto('/preview/photos')
  await expect(page.getByTestId('gallery').locator('li')).toHaveCount(3)
  await page.getByRole('button', { name: 'Z boku', exact: true }).click()
  await expect(page.getByTestId('gallery').locator('li')).toHaveCount(1)
  await page.getByRole('button', { name: 'Vše', exact: true }).click()
  await page.getByTestId('compare-toggle').click()
  const items = page.getByTestId('gallery').locator('li button')
  await items.nth(0).click()
  await items.nth(2).click()
  const cmp = page.getByTestId('compare')
  await expect(cmp).toContainText('63 dní mezi fotkami')
  await expect(cmp).toContainText('−2 kg')
  await cmp.getByRole('button', { name: 'Posuvník' }).click()
  await expect(cmp.getByRole('slider')).toBeVisible()
})

test('training templates fit the profile: sport first, equipment shown', async ({ page }) => {
  // preview profile: a runner at home without equipment
  await page.goto('/preview/train')
  const first = page.locator('[data-testid^="template-"]').first()
  await expect(first).toHaveAttribute('data-testid', 'template-runner-strength')
  await expect(first).toContainText('Pro váš sport')
  await expect(page.getByTestId('template-full-body-a')).toContainText(/půjde \d z 5 cviků/)
  await expect(page.getByTestId('template-home-bodyweight')).not.toContainText('půjde')
})

test('the diary opens with a food from a deep link already searched', async ({ page }) => {
  await page.goto('/preview/eat?add=almonds')
  const lunch = page.getByTestId('meal-lunch')
  await expect(lunch.getByRole('textbox').first()).toHaveValue('Mandle')
  await expect(lunch.getByRole('button', { name: /Mandle/ }).first()).toBeVisible()
})

test('today: strong recent pain gets its own tip; reading follows pain, goals and sport', async ({
  page,
}) => {
  // preview person: weight loss then muscle, lower back pain 7/10 yesterday, runs
  await page.goto('/preview/today')
  await expect(page.getByTestId('today-tip')).toContainText('7/10')
  const reading = page.getByTestId('today-reading').getByRole('link')
  await expect(reading).toHaveCount(3)
  await expect(reading.first()).toContainText('Bolest zad')
  // weekly overview from the check-in: this week vs last week
  const week = page.getByTestId('today-week')
  await expect(week.getByTestId('week-sleep')).toContainText('proti minulému týdnu')
  await expect(week.getByTestId('week-steps')).toContainText('+')
})

test('today check-in names the field that is out of range instead of a generic save error', async ({
  page,
}) => {
  await page.goto('/preview/today')
  const form = page.getByTestId('checkin')
  await form.getByLabel('Stres').fill('7')
  await form.getByRole('button', { name: 'Uložit' }).click()
  await expect(form.getByRole('status')).toHaveText('Zkontrolujte: Stres (rozsah 1–5).')
  await expect(form.getByLabel('Stres')).toHaveAttribute('aria-invalid', 'true')
  await expect(form.getByLabel('Stres')).toBeFocused()
})

test('mobility: routines that suit the profile come first and are marked', async ({ page }) => {
  // preview person: desk job, lower back pain, runs
  await page.goto('/preview/mobility')
  const items = page.locator('[data-testid^="routine-"]')
  await expect(items.nth(0)).toHaveAttribute('data-testid', 'routine-desk')
  await expect(items.nth(1)).toHaveAttribute('data-testid', 'routine-runners')
  await expect(items.nth(0)).toContainText('Pro vás')
  await expect(items.nth(2)).not.toContainText('Pro vás')
})

test('supplements: a vegan in winter sees B12 as needed, vitamin D, iodine and omega-3 to consider', async ({
  page,
}) => {
  await page.goto('/preview/supplements')
  const box = page.getByTestId('supp-suggestions')
  await expect(box.getByRole('listitem')).toHaveCount(4)
  await expect(box.getByRole('listitem').first()).toContainText('Nutné')
  await expect(box.getByRole('listitem').first()).toContainText('B12')
  await expect(box.getByRole('link').first()).toHaveAttribute('href', /\/doplnky\/vitamin-b12$/)
})

test('shop in English: headings, labels and the disclosure are English', async ({ page, context }) => {
  await context.addCookies([{ name: 'blwb-locale', value: 'en', url: 'http://localhost:3100' }])
  await page.goto('/preview/store')
  const main = page.locator('main')
  await expect(main).toContainText('How we choose')
  await expect(main).toContainText('Creatine')
  await expect(main).toContainText('Live cultures')
  await expect(page.getByTestId('affiliate-disclosure').first()).toContainText('affiliate links')
  // product names and descriptions come from Czech shops; the page's own words are English
  for (const cs of ['Jak vybíráme', 'Kde koupit', 'Doplněk stravy', 'Živé kultury'])
    await expect(main).not.toContainText(cs)
})

test('food diary in English shows English food and nutrient names', async ({ page, context }) => {
  await context.addCookies([{ name: 'blwb-locale', value: 'en', url: 'http://localhost:3100' }])
  await page.goto('/preview/eat?add=almonds')
  await expect(page.getByTestId('meal-breakfast')).toContainText('Rolled oats')
  const lunch = page.getByTestId('meal-lunch')
  await expect(lunch.getByRole('textbox').first()).toHaveValue('Almonds')
  await expect(lunch.getByRole('button', { name: /Almonds/ }).first()).toBeVisible()
  await expect(page.locator('main')).not.toContainText('Ovesné vločky')
  // numbers in English format (Czech would be "2 310")
  await expect(page.getByTestId('eat-week')).toContainText('2,310')
})

test("today: when data didn't load, it says so and the check-in can't overwrite the day with blanks", async ({
  page,
}) => {
  await page.goto('/preview/today-load-error')
  await expect(page.getByTestId('load-warning')).toBeVisible()
  await expect(page.getByTestId('checkin-locked')).toBeVisible()
  await expect(page.getByTestId('checkin').getByRole('button', { name: 'Uložit' })).toBeDisabled()
  await page.goto('/preview/today')
  await expect(page.getByTestId('load-warning')).toHaveCount(0)
  await expect(page.getByTestId('checkin').getByRole('button', { name: 'Uložit' })).toBeEnabled()
})

test('supplements: when the data could not be loaded, it says the warnings may be incomplete', async ({
  page,
}) => {
  await page.goto('/preview/stack-load-error')
  await expect(page.getByTestId('stack-load-error')).toContainText('upozornění na interakce')
  await page.goto('/preview/stack')
  await expect(page.getByTestId('stack-load-error')).toHaveCount(0)
})

test('supplements: each item shows the last 7 days as dots', async ({ page }) => {
  await page.goto('/preview/stack')
  const weeks = page.getByTestId('supp-week')
  await expect(weeks.first()).toHaveAttribute('aria-label', /6 ze 7|6 of 7/)
  await expect(weeks.nth(1)).toHaveAttribute('aria-label', /2 ze 7|2 of 7/)
})

test('Start workout links (?new=1) open an empty workout; the session page alone still goes back', async ({
  page,
}) => {
  await page.goto('/preview/session')
  await expect(page).toHaveURL(/\/preview\/train$/)
  await page.goto('/preview/session?new=1')
  await expect(page.getByTestId('add-exercise')).toBeVisible()
  // the flag is dropped, so a reload keeps this workout instead of starting another
  await expect(page).toHaveURL(/\/preview\/session$/)
})

test('Today: water card shows the day against the goal; a failed save puts the total back', async ({
  page,
}) => {
  await page.goto('/preview/today')
  const card = page.getByTestId('water-card')
  await expect(card).toContainText('cíl 2,8 l')
  await expect(page.getByTestId('water-total')).toHaveText('1,25')
  await expect(card.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1250')
  // the preview has no signed-in user, so saving fails: the optimistic total goes back and the error shows
  await page.getByTestId('water-add-250').click()
  await expect(page.getByTestId('water-error')).toBeVisible()
  await expect(page.getByTestId('water-total')).toHaveText('1,25')
})

test('Today: goal rings, the training week and a start button; + opens the quick log', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/preview/today')
  await expect(page.getByTestId('ring-kcal')).toContainText('640')
  await expect(page.getByTestId('rings-from-health')).toHaveText('ze Zdraví')
  // readiness: 6.75 h (−6), resting HR +3 (−9), HRV 8 % under (−5) → 60, a medium day, reasons listed
  await expect(page.getByTestId('readiness-score')).toHaveText('60')
  await expect(page.getByTestId('readiness')).toContainText('Trénuj, ale s rezervou')
  await expect(page.getByTestId('readiness-factors')).toContainText('Klidový tep 60 (obvykle 57)')
  // the week can be shared as text (clipboard where there is no share sheet)
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined }))
  await page.getByTestId('today-week').getByTestId('share').click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
    /^Můj týden \(průměr 7 dní\)\nSpánek: /,
  )
  await expect(page.getByTestId('today-badge')).toContainText('Osobní rekordy: 4 z 5')
  await expect(page.getByTestId('ring-water')).toContainText(/1\s?250\s*\/\s*2\s?800 ml/)
  await expect(page.getByTestId('streak')).toContainText('1 den v řadě')
  await expect(page.getByTestId('today-start-workout')).toHaveAttribute('href', '/train/session?new=1')
  await page.getByTestId('quick-add').click()
  await expect(page.getByTestId('quick-food')).toHaveAttribute('href', '/eat')
  await expect(page.getByTestId('quick-water')).toHaveAttribute('href', '/today#water')
  await page.keyboard.press('Escape')
  await expect(page.locator('#quick-add')).toHaveCount(0)
  await expect(page.getByTestId('quick-add')).toBeFocused()
})

test('Start workout during a running one resumes it, and finishing it does not start another', async ({
  page,
}) => {
  await page.goto('/preview/train')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByTestId('start-workout').click()
  await page.getByTestId('add-exercise').click()
  await page.getByTestId('exercise-search').fill('bench press')
  await page.getByTestId('pick-barbell-bench-press').click()
  // "Start workout" on Today / the + menu while this one runs
  await page.goto('/preview/session?new=1')
  const ex = page.getByTestId('exercise-barbell-bench-press')
  await expect(ex).toBeVisible() // the running workout, not a new one
  await expect(page).toHaveURL(/\/preview\/session$/)
  await ex.getByLabel('kg').first().fill('80')
  await ex
    .getByLabel(/Opak|Reps/)
    .first()
    .fill('8')
  await ex.getByTestId('set-done').first().click()
  await page.getByTestId('finish-workout').click()
  await expect(page).toHaveURL(/\/preview\/train/)
  // the flag left in the address used to start an empty workout right after Finish
  await expect(page.getByTestId('resume-workout')).toHaveCount(0)
  // the finished card sums the workout up: 80 kg × 8 = 640 kg in one set of one exercise
  const summary = page.getByTestId('workout-summary')
  await expect(summary).toContainText('640')
  await expect(summary).toContainText(/Hotových sérií\s*1/)
  await expect(summary).toContainText(/Cviky\s*1/)
  // Share: without a share sheet in the test browser, the summary goes to the clipboard
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined }))
  await page.getByTestId('workout-finished').getByTestId('share').click()
  await expect(page.getByTestId('workout-finished').getByTestId('share')).toContainText('Zkopírováno')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/640 kg, 1 série, 1 cvik\./)
})
