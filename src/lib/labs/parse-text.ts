import { normalizeRow, type LabCandidate } from './markers'

const num = (s: string) => Number(s.replace(/[\s\u00a0]/g, '').replace(',', '.'))

// name (must contain a letter) · value (thousands may be split by a space: "1 250", but not "250 150 - 400", where
// 150 starts the range) · optional unit ("10^9/l" counts too) · optional range "a - b" or "< b" · optional unit after
// the range (some printouts put a flag where the unit goes: "5,9 H 3,9 - 5,6 mmol/l"); the range may start
// with "ref." ("(ref. 3,9–5,6)")
const VALUE = String.raw`-?\d{1,3}(?:[ \u00a0]\d{3}(?![\d^*])(?!\s*[-–—]))+(?:[.,]\d+)?|-?\d+(?:[.,]\d+)?`
const UNIT = String.raw`10\s*[\^*]\s*\d+\s*\/\s*[lL]|[^\s\d<>()[\]][^\s()[\]]*`
const LINE = new RegExp(
  String.raw`^\s*(?=[^\n]*?\p{L})(.*?[\p{L})\d])\s*[:\s]\s*([<>]?)\s*(${VALUE})\s*(?:(${UNIT}))?\s*[([]?\s*(?:ref\.?\s*)?(?:(\d+(?:[.,]\d+)?)\s*[-–—]\s*(\d+(?:[.,]\d+)?)|([<>≤≥])\s*(\d+(?:[.,]\d+)?))?\s*[)\]]?\s*(?:(${UNIT}))?`,
  'u',
)

/**
 * Deterministic parser for lab results pasted as text (one result per line).
 * Used when no AI key is configured and as a cross-check for AI extraction.
 * Only rows that match a known marker are returned.
 */
export function parseLabText(text: string): LabCandidate[] {
  const out: LabCandidate[] = []
  const seen = new Set<string>()
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\t/g, ' ').trim()
    if (line.length < 3) continue
    const m = LINE.exec(line)
    if (!m) continue
    const [, name, , value, unit, lo, hi, op, bound, unitAfter] = m
    let refLow: number | null = lo ? num(lo) : null
    let refHigh: number | null = hi ? num(hi) : null
    if (op && bound) {
      if (op === '<' || op === '≤') refHigh = num(bound)
      else refLow = num(bound)
    }
    // a unit that is really a flag ("H", "L", "*") is not a unit; then the one after the range is
    const isFlag = (x?: string) => !!x && /^[HL*↑↓!]+$/.test(x)
    const u = unit && !isFlag(unit) ? unit : unitAfter && !isFlag(unitAfter) ? unitAfter : ''
    const row = normalizeRow({ name, value: num(value), unit: u, ref_low: refLow, ref_high: refHigh })
    if (!row.marker || seen.has(row.marker)) continue
    seen.add(row.marker)
    out.push(row)
  }
  return out
}
