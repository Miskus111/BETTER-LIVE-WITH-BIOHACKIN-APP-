/**
 * Physician review sheet for the app's safety rules: the pain red-flag questions per body region and what each
 * answer leads to, the supplement interactions and "avoid if" conditions, the medicine names the app recognises
 * in the free-text medication list, and the coach's fixed emergency replies.
 * Regenerate after changing any of them:  npm run review:safety  (CI fails when the file is stale).
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { EMERGENCY, FLAGS_BY_REGION, RED_FLAGS, type Region } from '../src/lib/pain/red-flags'
import { SUPPLEMENTS, type InteractionKey, type Supplement } from '../src/data/supplement-library'
import { MED_PATTERNS } from '../src/lib/supplements/safety'
import { FIXED_REPLY } from '../src/lib/coach/safety'

const cs = JSON.parse(readFileSync('messages/cs.json', 'utf8')) as {
  mob: { flags: Record<string, string>; regions: Record<string, string> } & Record<string, string>
}

const MED: Record<InteractionKey, string> = {
  anticoagulants: 'léky na ředění krve',
  levothyroxine: 'levothyroxin (štítná žláza)',
  antibiotics_quinolone_tetracycline: 'antibiotika (chinolony, tetracykliny)',
  metformin: 'metformin',
  antidepressants: 'antidepresiva (SSRI/SNRI)',
  blood_pressure: 'léky na tlak',
  diuretics: 'diuretika',
  sedatives: 'sedativa a léky na spaní',
  calcium_supplement: 'doplněk vápníku',
  iron_supplement: 'doplněk železa',
  stimulants: 'stimulancia (ADHD aj.)',
  immunosuppressants: 'imunosupresiva, chemoterapie',
}
const AVOID: Record<Supplement['avoidIf'][number], string> = {
  pregnancy: 'těhotenství',
  breastfeeding: 'kojení',
  kidney: 'onemocnění ledvin',
  liver: 'onemocnění jater',
  anticoagulants: 'léky na ředění krve',
  thyroid: 'onemocnění štítné žlázy',
  under18: 'pod 18 let',
}
/** a multi-line reply (with a bullet list) as one checklist line */
const oneLine = (s: string) => s.replace(/\n+- /g, ' · ').replace(/\n+/g, ' ')

const SEVERITY = { avoid: 'nekombinovat', caution: 'opatrně', timing: 'odstup v čase' } as const

const lines: string[] = [
  '# Lékařská kontrola — bezpečnostní pravidla v aplikaci',
  '',
  'Vygenerováno z kódu aplikace (`npm run review:safety`). U každé položky zaškrtněte, že je správná a bezpečná; ' +
    'když ne, připište poznámku. Hlavně: chybí nějaký varovný příznak, interakce nebo běžný lék?',
  '',
  '## 1. Bolest: varovné příznaky před cvičením',
  '',
  'Než aplikace nabídne cviky, zeptá se na tyto příznaky. Jakékoli „ano“ cvičení zablokuje.',
  '',
  `- [ ] **Výsledek „${cs.mob.emergencyTitle}“:** ${cs.mob.emergencyText}`,
  `- [ ] **Výsledek „${cs.mob.doctorTitle}“:** ${cs.mob.doctorText}`,
  '',
  '**Příznaky** (🚑 = vede na 155 / pohotovost, jinak k lékaři):',
  '',
  ...RED_FLAGS.map((f) => `- [ ] ${EMERGENCY.includes(f) ? '🚑 ' : ''}${cs.mob.flags[f]}`),
  '',
  '**Na které příznaky se ptá u které části těla:**',
  '',
  ...(Object.entries(FLAGS_BY_REGION) as [Region, string[]][]).map(
    ([r, flags]) => `- [ ] **${cs.mob.regions[r]}:** ${flags.map((f) => cs.mob.flags[f]).join(' · ')}`,
  ),
  '',
  '**Po rutině mobility: rada podle bolesti během cvičení (semafor)**',
  '',
  `- [ ] ${cs.mob.step_progress}`,
  `- [ ] ${cs.mob.step_hold}`,
  `- [ ] ${cs.mob.step_regress}`,
  `- [ ] Vždy připojeno: ${cs.mob.stepMorning}`,
  '',
  '## 2. Doplňky: interakce a kdy se vyhnout',
  '',
]
for (const s of SUPPLEMENTS) {
  if (!s.interactions.length && !s.avoidIf.length) continue
  lines.push(`**${s.name.cs}**`, '')
  for (const i of s.interactions) lines.push(`- [ ] ${MED[i.with]} — ${SEVERITY[i.severity]}: ${i.text.cs}`)
  if (s.avoidIf.length) lines.push(`- [ ] Nevhodné při: ${s.avoidIf.map((a) => AVOID[a]).join(', ')}`)
  lines.push('')
}
lines.push(
  '## 3. Které léky aplikace pozná v poznámce uživatele',
  '',
  'Uživatel píše léky volným textem; tato slova (i části slov, bez ohledu na velikost písmen) zařadí lék do skupiny. ' +
    'Lék, který tu chybí, upozornění na interakci nespustí.',
  '',
  ...MED_PATTERNS.map(([k, re]) => `- [ ] **${MED[k]}:** ${re.source.split('|').join(', ')}`),
  '',
  '## 4. AI kouč: pevné odpovědi při ohrožení',
  '',
  'Tyto zprávy se nikdy neposílají modelu; aplikace odpoví přímo tímto textem.',
  '',
  `- [ ] **Akutní stav:** ${oneLine(FIXED_REPLY.emergency.cs)}`,
  `- [ ] **Krize / sebepoškození:** ${oneLine(FIXED_REPLY.crisis.cs)}`,
  '',
  '## 5. Pokyny pro AI kouče (anglicky, přesně jak je dostává model)',
  '',
  'Celý text systémových pokynů; zvlášť prosím zkontrolujte bezpečnostní pravidla.',
  '',
  ...readFileSync('system-prompt.md', 'utf8')
    .trim()
    .split('\n')
    .map((l) => (l.startsWith('#') ? `#${l.replace(/^#+/, '##')}` : l)),
  '',
  'Poznámky lékaře:',
  '',
)
writeFileSync('docs/lekarska-kontrola-bezpecnost.md', lines.join('\n').trimEnd() + '\n')
console.log(
  `✓ docs/lekarska-kontrola-bezpecnost.md — ${RED_FLAGS.length} red flags, ${SUPPLEMENTS.length} supplements`,
)
