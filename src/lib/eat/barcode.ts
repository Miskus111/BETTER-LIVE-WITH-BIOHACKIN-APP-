/** A packaged food found by its barcode, per 100 g. */
export interface ScannedFood {
  barcode: string
  name: string
  brand: string | null
  kcal: number
  protein: number
  fat: number
  carbs: number
  fiber: number
  /** grams in one serving when the label says so */
  servingG: number | null
}

/** EAN-8, UPC-A (12), EAN-13 and GTIN-14 with a valid check digit. */
export function isBarcode(code: string): boolean {
  if (!/^(\d{8}|\d{12,14})$/.test(code)) return false
  const digits = code.split('').map(Number)
  const check = digits.pop()!
  const sum = digits.reverse().reduce((s, d, i) => s + d * (i % 2 === 0 ? 3 : 1), 0)
  return (10 - (sum % 10)) % 10 === check
}

const num = (v: unknown) => {
  const n = typeof v === 'string' ? Number(v.replace(',', '.')) : typeof v === 'number' ? v : NaN
  return Number.isFinite(n) && n >= 0 ? n : null
}
const r1 = (v: number) => Math.round(v * 10) / 10

/**
 * An Open Food Facts product (API v2, `product` object) as a diary food. Needs a name and energy per 100 g
 * (kcal, or kJ converted); missing macros count as 0. Implausible energy (> 900 kcal / 100 g) is refused.
 */
export function offToFood(barcode: string, product: unknown, locale: 'cs' | 'en'): ScannedFood | null {
  if (!product || typeof product !== 'object') return null
  const p = product as Record<string, unknown>
  const n = (p.nutriments ?? {}) as Record<string, unknown>
  const name = [p[`product_name_${locale}`], p.product_name, p.generic_name].find(
    (x): x is string => typeof x === 'string' && x.trim().length > 0,
  )
  const kcal = num(n['energy-kcal_100g']) ?? (num(n['energy-kj_100g']) ?? num(n.energy_100g) ?? NaN) / 4.184
  if (!name || !Number.isFinite(kcal) || kcal > 900) return null
  const serving = num(p.serving_quantity)
  return {
    barcode,
    name: name.trim(),
    brand: typeof p.brands === 'string' && p.brands.trim() ? p.brands.split(',')[0].trim() : null,
    kcal: Math.round(kcal),
    protein: r1(num(n.proteins_100g) ?? 0),
    fat: r1(num(n.fat_100g) ?? 0),
    carbs: r1(num(n.carbohydrates_100g) ?? 0),
    fiber: r1(num(n.fiber_100g) ?? 0),
    servingG: serving && serving > 0 && serving <= 2000 ? serving : null,
  }
}

/** Open Food Facts lookup URL with only the fields the diary needs. */
export const offUrl = (barcode: string) =>
  `https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=product_name,product_name_cs,product_name_en,generic_name,brands,nutriments,serving_quantity`

/** The diary row for `grams` of a scanned food (values scaled from per 100 g). */
export function scannedEntry(f: ScannedFood, grams: number) {
  const k = grams / 100
  return {
    title: f.brand ? `${f.name} (${f.brand})` : f.name,
    grams,
    kcal: Math.round(f.kcal * k),
    protein_g: +(f.protein * k).toFixed(1),
    fat_g: +(f.fat * k).toFixed(1),
    carbs_g: +(f.carbs * k).toFixed(1),
    fiber_g: +(f.fiber * k).toFixed(1),
  }
}
