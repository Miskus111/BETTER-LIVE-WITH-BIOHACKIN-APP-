/**
 * Reads the file Apple Health makes with "Export All Health Data" (export.zip, or the export.xml inside it) in
 * the browser, piece by piece (exports can be hundreds of MB), and sums it up per day for the import: steps,
 * water, resting heart rate, HRV, sleep and weight. Only the daily numbers leave the phone.
 */
import type { HealthDay } from './import'

// ── zip: find export.xml and stream it out (no library: the browser inflates) ─────────────────────────────────

interface ZipEntry {
  name: string
  method: number
  compressedSize: number
  localHeader: number
}

const u16 = (v: DataView, o: number) => v.getUint16(o, true)
const u32 = (v: DataView, o: number) => v.getUint32(o, true)
const u64 = (v: DataView, o: number) => Number(v.getBigUint64(o, true))

async function view(blob: Blob, start: number, end: number) {
  return new DataView(await blob.slice(start, end).arrayBuffer())
}

/** The entries of a zip's central directory (Zip64 included: big exports need it). */
export async function zipEntries(blob: Blob): Promise<ZipEntry[]> {
  const tailStart = Math.max(0, blob.size - 65_557)
  const tail = await view(blob, tailStart, blob.size)
  let eocd = -1
  for (let i = tail.byteLength - 22; i >= 0; i--)
    if (u32(tail, i) === 0x06054b50) {
      eocd = i
      break
    }
  if (eocd < 0) throw new Error('not a zip')
  let count = u16(tail, eocd + 10)
  let dirSize = u32(tail, eocd + 12)
  let dirStart = u32(tail, eocd + 16)
  // Zip64: the end record points to a Zip64 end record with the real numbers
  if (dirStart === 0xffffffff || count === 0xffff) {
    const loc = eocd - 20
    if (loc >= 0 && u32(tail, loc) === 0x07064b50) {
      const z = u64(tail, loc + 8)
      const z64 = await view(blob, z, z + 56)
      count = u64(z64, 32)
      dirSize = u64(z64, 40)
      dirStart = u64(z64, 48)
    }
  }
  const dir = await view(blob, dirStart, dirStart + dirSize)
  const out: ZipEntry[] = []
  let p = 0
  for (let n = 0; n < count && p + 46 <= dir.byteLength; n++) {
    if (u32(dir, p) !== 0x02014b50) break
    const method = u16(dir, p + 10)
    let compressedSize = u32(dir, p + 20)
    let uncompressed = u32(dir, p + 24)
    const nameLen = u16(dir, p + 28)
    const extraLen = u16(dir, p + 30)
    const commentLen = u16(dir, p + 32)
    let localHeader = u32(dir, p + 42)
    const name = new TextDecoder().decode(new Uint8Array(dir.buffer, dir.byteOffset + p + 46, nameLen))
    // Zip64 extra field: 8-byte sizes / offset for the values marked 0xffffffff, in this order
    let e = p + 46 + nameLen
    const eEnd = e + extraLen
    while (e + 4 <= eEnd) {
      const id = u16(dir, e)
      const size = u16(dir, e + 2)
      if (id === 0x0001) {
        let q = e + 4
        if (uncompressed === 0xffffffff) {
          uncompressed = u64(dir, q)
          q += 8
        }
        if (compressedSize === 0xffffffff) {
          compressedSize = u64(dir, q)
          q += 8
        }
        if (localHeader === 0xffffffff) localHeader = u64(dir, q)
      }
      e += 4 + size
    }
    out.push({ name, method, compressedSize, localHeader })
    p += 46 + nameLen + extraLen + commentLen
  }
  return out
}

/** The text of one zip entry as a stream of decoded chunks. */
export async function zipEntryText(blob: Blob, entry: ZipEntry): Promise<ReadableStream<string>> {
  const lh = await view(blob, entry.localHeader, entry.localHeader + 30)
  if (u32(lh, 0) !== 0x04034b50) throw new Error('bad zip entry')
  const start = entry.localHeader + 30 + u16(lh, 26) + u16(lh, 28)
  const raw = blob.slice(start, start + entry.compressedSize).stream()
  const bytes =
    entry.method === 8
      ? raw.pipeThrough(
          new DecompressionStream('deflate-raw') as unknown as TransformStream<Uint8Array, Uint8Array>,
        )
      : raw
  return bytes.pipeThrough(new TextDecoderStream() as unknown as TransformStream<Uint8Array, string>)
}

/** export.xml's text from what the person picked: the zip from the Health app, or the XML itself. */
export async function appleExportText(file: Blob & { name?: string }): Promise<ReadableStream<string>> {
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer())
  const isZip = head[0] === 0x50 && head[1] === 0x4b
  if (!isZip)
    return file
      .stream()
      .pipeThrough(new TextDecoderStream() as unknown as TransformStream<Uint8Array, string>)
  const entries = await zipEntries(file)
  // "export.xml" (Czech exports keep the name); never the clinical-records or ECG files
  const xml =
    entries.find((e) => /(^|\/)export\.xml$/i.test(e.name)) ??
    entries.find((e) => /\.xml$/i.test(e.name) && !/cda|clinical/i.test(e.name))
  if (!xml) throw new Error('no export.xml')
  return zipEntryText(file, xml)
}

// ── export.xml → days ──────────────────────────────────────────────────────────────────────────────────────

const TYPES = {
  HKQuantityTypeIdentifierStepCount: 'steps',
  HKQuantityTypeIdentifierDietaryWater: 'water',
  HKQuantityTypeIdentifierRestingHeartRate: 'resting_hr',
  HKQuantityTypeIdentifierHeartRateVariabilitySDNN: 'hrv',
  HKQuantityTypeIdentifierBodyMass: 'weight',
  HKCategoryTypeIdentifierSleepAnalysis: 'sleep',
} as const
type Kind = (typeof TYPES)[keyof typeof TYPES]

const attr = (tag: string, name: string) => new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1]
/** "2026-11-30 07:12:00 +0100" → ms since epoch */
const when = (s: string) => Date.parse(s.replace(' ', 'T').replace(/ ([+-]\d{2})(\d{2})$/, '$1:$2'))

/** Sums per day and source, so a step counted by both the iPhone and the Watch counts once (the larger one). */
class PerSource {
  private m = new Map<string, Map<string, number>>()
  add(day: string, source: string, v: number) {
    const d = this.m.get(day) ?? new Map<string, number>()
    d.set(source, (d.get(source) ?? 0) + v)
    this.m.set(day, d)
  }
  get(day: string) {
    const d = this.m.get(day)
    return d ? Math.max(...d.values()) : undefined
  }
}

export interface AppleSummary {
  days: HealthDay[]
  records: number
}

/**
 * Daily numbers for the last `days` days (ending `today`) from export.xml text chunks. Steps and water: per-source
 * sums, the larger source wins. Resting HR and HRV: the day's mean. Weight: the day's last weigh-in. Sleep: time
 * asleep (core, deep, REM or unspecified) in the night that ended that morning.
 */
export async function summarizeAppleExport(
  chunks: AsyncIterable<string> | ReadableStream<string>,
  today: string,
  days = 62,
  onProgress?: (chars: number) => void,
): Promise<AppleSummary> {
  const from = new Date(Date.parse(`${today}T00:00:00Z`) - (days - 1) * 864e5).toISOString().slice(0, 10)
  const steps = new PerSource()
  const water = new PerSource()
  const sleep = new PerSource()
  const mean = { resting_hr: new Map<string, [number, number]>(), hrv: new Map<string, [number, number]>() }
  const weight = new Map<string, [number, number]>() // day → [time, kg]
  let records = 0
  let buf = ''
  let seen = 0

  const take = (tag: string) => {
    const type = attr(tag, 'type') as keyof typeof TYPES | undefined
    const kind: Kind | undefined = type && TYPES[type]
    if (!kind) return
    const start = attr(tag, 'startDate')
    const end = attr(tag, 'endDate')
    if (!start || !end) return
    // sleep belongs to the morning it ended; everything else to the day it started
    const day = (kind === 'sleep' ? end : start).slice(0, 10)
    if (day < from || day > today) return
    const source = attr(tag, 'sourceName') ?? ''
    records++
    if (kind === 'sleep') {
      if (!/Asleep/.test(attr(tag, 'value') ?? '')) return
      const min = (when(end) - when(start)) / 60000
      if (min > 0 && min < 24 * 60) sleep.add(day, source, min)
      return
    }
    let v = Number(attr(tag, 'value'))
    if (!Number.isFinite(v)) return
    const unit = attr(tag, 'unit') ?? ''
    if (kind === 'steps') steps.add(day, source, v)
    else if (kind === 'water') {
      v = unit === 'L' ? v * 1000 : unit === 'fl_oz_us' ? v * 29.5735 : unit === 'cL' ? v * 10 : v
      water.add(day, source, v)
    } else if (kind === 'weight') {
      v = unit === 'lb' ? v * 0.45359237 : unit === 'g' ? v / 1000 : v
      const t = when(start)
      const prev = weight.get(day)
      if (!prev || t >= prev[0]) weight.set(day, [t, v])
    } else {
      const m = mean[kind]
      const [s, n] = m.get(day) ?? [0, 0]
      m.set(day, [s + v, n + 1])
    }
  }

  const iterable: AsyncIterable<string> =
    Symbol.asyncIterator in chunks
      ? (chunks as AsyncIterable<string>)
      : {
          async *[Symbol.asyncIterator]() {
            const r = (chunks as ReadableStream<string>).getReader()
            for (;;) {
              const { done, value } = await r.read()
              if (done) return
              yield value
            }
          },
        }
  for await (const chunk of iterable) {
    seen += chunk.length
    buf += chunk
    let i = 0
    for (;;) {
      const s = buf.indexOf('<Record ', i)
      if (s < 0) {
        // keep a possible start of a tag cut at the chunk's end
        i = Math.max(i, buf.length - 8)
        break
      }
      const e = buf.indexOf('>', s)
      if (e < 0) {
        i = s
        break
      }
      take(buf.slice(s, e + 1))
      i = e + 1
    }
    buf = buf.slice(i)
    onProgress?.(seen)
  }

  const out: HealthDay[] = []
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${today}T00:00:00Z`); t += 864e5) {
    const date = new Date(t).toISOString().slice(0, 10)
    const avg = (m: Map<string, [number, number]>) => {
      const x = m.get(date)
      return x ? Math.round(x[0] / x[1]) : undefined
    }
    const day: HealthDay = { date }
    const st = steps.get(date)
    if (st !== undefined) day.steps = Math.round(st)
    const wa = water.get(date)
    if (wa !== undefined) day.water_ml = Math.round(wa)
    const rhr = avg(mean.resting_hr)
    if (rhr !== undefined) day.resting_hr = rhr
    const hrv = avg(mean.hrv)
    if (hrv !== undefined) day.hrv_ms = hrv
    const sl = sleep.get(date)
    if (sl !== undefined) day.sleep_min = Math.round(sl)
    const w = weight.get(date)
    if (w) day.weight_kg = Math.round(w[1] * 10) / 10
    if (Object.keys(day).length > 1) out.push(day)
  }
  return { days: out, records }
}
