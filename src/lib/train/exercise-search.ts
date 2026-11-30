import type { Exercise } from '@/data/exercises'
import { norm, stemSet, stems } from '@/lib/guide-search'

/**
 * Exercise search for the picker and the library: every word must appear in the Czech or English name, also by its
 * stem ("dřepy" → Dřep, "shyby" → Shyb, "tlaky" → Tlak), in any order ("dřep činka"). Results by how well the name
 * of the reader's language matches, then alphabetically.
 */
const cache = new WeakMap<Exercise, { hay: string; stems: Set<string>; cs: string[]; en: string[] }>()
function fields(e: Exercise) {
  let c = cache.get(e)
  if (!c) {
    const cs = norm(e.name.cs)
    const en = norm(e.name.en)
    c = {
      hay: `${cs} ${en}`,
      stems: stemSet(`${cs} ${en}`),
      cs: cs.split(/[^a-z0-9]+/),
      en: en.split(/[^a-z0-9]+/),
    }
    cache.set(e, c)
  }
  return c
}

export function searchExercises(list: Exercise[], query: string, locale: 'cs' | 'en'): Exercise[] {
  const words = norm(query).split(/\s+/).filter(Boolean)
  const byName = (a: Exercise, b: Exercise) => a.name[locale].localeCompare(b.name[locale], locale)
  if (!words.length) return [...list].sort(byName)
  const scored: { e: Exercise; score: number }[] = []
  for (const e of list) {
    const f = fields(e)
    const own = locale === 'cs' ? f.cs : f.en
    let score = 0
    let ok = true
    for (const w of words) {
      if (own[0] === w || own[0]?.startsWith(w)) score += 4
      else if (own.includes(w)) score += 3
      else if (f.hay.includes(w)) score += 2
      else if (stems(w).some((s) => f.stems.has(s))) score += 1
      else {
        ok = false
        break
      }
    }
    if (ok) scored.push({ e, score })
  }
  return scored.sort((a, b) => b.score - a.score || byName(a.e, b.e)).map((x) => x.e)
}
