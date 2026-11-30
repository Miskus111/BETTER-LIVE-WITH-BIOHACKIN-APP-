import type { Food } from '@/data/types'
import { norm, stemSet, stems } from '@/lib/guide-search'
import { foodAliases } from './aliases'

/**
 * How well a food's own name answers the query — for ordering the diary's results. The filter (matchesText) also
 * looks at the category and preparation, so "mléko" matches eggs ("Mléko, sýry a vejce") and "sýr" matches raw
 * beef ("syrové"); those must come after foods actually named that way.
 */
const cache = new WeakMap<Food, { name: string; words: string[]; nameStems: Set<string>; other: string }>()
function fields(f: Food) {
  let c = cache.get(f)
  if (!c) {
    const name = norm(f.name)
    c = {
      name,
      words: name.split(/[^a-z0-9]+/),
      nameStems: stemSet(name),
      other: norm(`${f.nameEn} ${foodAliases(f)}`),
    }
    cache.set(f, c)
  }
  return c
}

export function foodScore(f: Food, query: string): number {
  const { name, words, nameStems, other } = fields(f)
  let score = 0
  for (const w of norm(query).split(/\s+/).filter(Boolean)) {
    if (words[0] === w) score += 7 // the name starts with the very word ("Mléko plnotučné")
    else if (words.includes(w)) score += 6 // the word elsewhere ("Cottage sýr") beats a longer word ("Syrovátkový")
    else if (name.startsWith(w)) score += 5
    else if (stems(w).some((s) => nameStems.has(s))) score += 4
    else if (name.includes(w)) score += 3
    else if (other.split(/\s+/).includes(w) || other.includes(w)) score += 2
  }
  return score
}
