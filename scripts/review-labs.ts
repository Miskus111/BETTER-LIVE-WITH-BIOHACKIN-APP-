/**
 * Physician review sheet for the lab markers: every marker the app recognises, with its canonical unit, the generic
 * adult range used when a report has none, the "see a doctor today" limits and the units it converts from.
 * Regenerate after changing src/lib/labs/markers.ts:  npm run review:labs  (CI fails when the file is stale).
 */
import { writeFileSync } from 'node:fs'
import { MARKERS, type MarkerCategory } from '../src/lib/labs/markers'

const CATEGORY: Record<MarkerCategory, string> = {
  metabolic: 'Metabolismus a cukr',
  lipids: 'Tuky v krvi',
  liver: 'Játra',
  kidney: 'Ledviny',
  thyroid: 'Štítná žláza',
  blood: 'Krevní obraz',
  iron: 'Železo',
  vitamins: 'Vitamíny',
  minerals: 'Minerály',
  inflammation: 'Zánět',
  hormones: 'Hormony',
}

const n = (v: number | undefined) => (v === undefined ? '—' : String(v).replace('.', ','))
const range = (lo?: number, hi?: number) =>
  lo === undefined && hi === undefined
    ? '—'
    : lo === undefined
      ? `< ${n(hi)}`
      : hi === undefined
        ? `> ${n(lo)}`
        : `${n(lo)} – ${n(hi)}`

/** "see a doctor today" limits: below the low one, above the high one */
const critical = (lo?: number, hi?: number) =>
  lo === undefined && hi === undefined
    ? 'bez kritické meze'
    : `kritické: ${[lo !== undefined ? `pod ${n(lo)}` : '', hi !== undefined ? `nad ${n(hi)}` : ''].filter(Boolean).join(' / ')}`

const lines: string[] = [
  '# Lékařská kontrola — laboratorní hodnoty v aplikaci',
  '',
  `Vygenerováno ${new Date().toISOString().slice(0, 10)} z \`src/lib/labs/markers.ts\` (\`npm run review:labs\`).`,
  '',
  '**Jak kontrolovat:** U každé hodnoty zaškrtněte, že obecné rozmezí a kritické meze jsou pro dospělé správné. Obecné',
  'rozmezí se použije, jen když výsledek z laboratoře žádné rozmezí nemá — rozmezí laboratoře má vždy přednost.',
  'Kritická mez znamená, že aplikace uživateli doporučí lékaře ještě ten den.',
  '',
  `Hodnot: ${MARKERS.length}.`,
  '',
]
for (const cat of Object.keys(CATEGORY) as MarkerCategory[]) {
  const ms = MARKERS.filter((m) => m.category === cat)
  if (!ms.length) continue
  lines.push(`## ${CATEGORY[cat]}`, '')
  for (const m of ms) {
    const conv = m.convert
      ? Object.entries(m.convert)
          .map(([u, f]) => `${u} × ${n(f)}`)
          .join(', ')
      : ''
    // HbA1c from % (NGSP/DCCT) is not a factor but a formula — keep it in sync with toCanonical()
    const formula = m.key === 'hba1c' ? '; převod z % podle IFCC: (% − 2,15) × 10,929' : ''
    lines.push(
      `- [ ] **${m.cs}** (${m.unit}) — obecné rozmezí ${range(m.low, m.high)}; ${critical(m.criticalLow, m.criticalHigh)}` +
        (conv ? `; převod z ${conv}` : '') +
        formula,
    )
  }
  lines.push('', 'Poznámky lékaře:', '', '')
}
writeFileSync('docs/lekarska-kontrola-laborator.md', lines.join('\n').trimEnd() + '\n')
console.log(`✓ docs/lekarska-kontrola-laborator.md — ${MARKERS.length} markers`)
