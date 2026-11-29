export type FieldLimit = { readonly min: number; readonly max: number; readonly int: boolean }

/**
 * A typed number field: '' → null (a deliberate clear), a valid number → that number, anything else → undefined.
 * Accepts a decimal comma and spaces as thousands separators ("12 500").
 */
export function parseNumberField(raw: string, l: FieldLimit): number | null | undefined {
  const s = raw.trim().replace(/\s+/g, '').replace(',', '.')
  if (s === '') return null
  if (!/^\d+(\.\d+)?$/.test(s)) return undefined
  const v = Number(s)
  if (v < l.min || v > l.max || (l.int && !Number.isInteger(v))) return undefined
  return v
}
