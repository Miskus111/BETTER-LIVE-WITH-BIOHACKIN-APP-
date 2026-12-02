import { CHECKIN_LIMITS } from '@/lib/today/checkin'
import { MEASUREMENT_LIMITS } from '@/lib/body/measurement'

/** One day of data from Apple Health / Health Connect, already checked against the app's ranges. */
export interface HealthDay {
  date: string // YYYY-MM-DD, the day the values belong to
  steps?: number
  water_ml?: number
  resting_hr?: number
  hrv_ms?: number
  /** last night's sleep (the night before `date`) in minutes */
  sleep_min?: number
  weight_kg?: number
}

export const MAX_DAYS = 62

/** Accepted names per field: ours, camelCase and the words automations tend to use. */
const ALIASES: Record<Exclude<keyof HealthDay, 'date'>, string[]> = {
  steps: ['steps', 'step_count', 'stepCount', 'kroky', 'počet_kroků'],
  water_ml: ['water_ml', 'waterMl', 'water', 'voda'],
  resting_hr: ['resting_hr', 'restingHr', 'resting_heart_rate', 'restingHeartRate'],
  hrv_ms: ['hrv_ms', 'hrvMs', 'hrv', 'heart_rate_variability'],
  sleep_min: ['sleep_min', 'sleepMin', 'sleep_minutes'],
  // Google Fit's daily CSV (Takeout) names it "Average weight (kg)"
  weight_kg: ['weight_kg', 'weightKg', 'weight', 'body_mass', 'average_weight_(kg)', 'váha', 'hmotnost'],
}
const SLEEP_HOURS = ['sleep_hours', 'sleepHours', 'sleep', 'sleep_h']

/**
 * "7,5", "7.5", 7.5 and "8 123" all read as numbers, also with a unit after them as Shortcuts often write it
 * ("81,2 kg", "8 123 kroků"); "7:30" (hours:minutes) reads as 7.5. Empty and junk are undefined.
 */
export function readNumber(v: unknown): number | undefined {
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined
  if (typeof v !== 'string') return undefined
  const s = v.trim().replace(/[\u00a0\u202f]/g, ' ')
  const hm = /^(\d{1,2}):([0-5]\d)$/.exec(s)
  if (hm) return Number(hm[1]) + Number(hm[2]) / 60
  const m = /^(-?\d{1,3}(?: \d{3})+|-?\d+)(?:[.,](\d+))?\s*[\p{L}/%°]*\.?$/u.exec(s)
  if (!m) return undefined
  return Number(`${m[1].replace(/ /g, '')}${m[2] ? `.${m[2]}` : ''}`)
}

const pick = (o: Record<string, unknown>, keys: string[]) => {
  for (const k of keys) if (o[k] !== undefined && o[k] !== null && o[k] !== '') return readNumber(o[k])
  return undefined
}

const inRange = (v: number | undefined, l: { min: number; max: number; int: boolean }) => {
  if (v === undefined) return undefined
  const x = l.int ? Math.round(v) : Math.round(v * 10) / 10
  return x >= l.min && x <= l.max ? x : undefined
}

const dayMs = (d: string) => Date.parse(`${d}T00:00:00Z`)

export type ParseResult = { ok: true; days: HealthDay[]; skipped: number } | { ok: false; error: string }

/**
 * Accepts one day (`{date, steps, …}`), a list of days, or `{entries: [...]}` / `{days: [...]}`. A day without a
 * date is `today`. Values outside the app's ranges are dropped (the rest of the day is kept); days in the future,
 * more than a year back or with nothing usable are skipped and counted.
 */
export function parseHealthPayload(body: unknown, today: string): ParseResult {
  const list = Array.isArray(body)
    ? body
    : body && typeof body === 'object'
      ? ((body as Record<string, unknown>).entries ?? (body as Record<string, unknown>).days ?? [body])
      : null
  if (!Array.isArray(list)) return { ok: false, error: 'expected an object or a list of days' }
  if (list.length > MAX_DAYS) return { ok: false, error: `at most ${MAX_DAYS} days per request` }
  const oldest = dayMs(today) - 400 * 864e5
  const byDate = new Map<string, HealthDay>()
  let skipped = 0
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') {
      skipped++
      continue
    }
    const o = raw as Record<string, unknown>
    const date = typeof o.date === 'string' && o.date ? o.date.slice(0, 10) : today
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(dayMs(date)) ||
      date > today ||
      dayMs(date) < oldest
    ) {
      skipped++
      continue
    }
    const hours = pick(o, SLEEP_HOURS)
    const minutes = pick(o, ALIASES.sleep_min) ?? (hours === undefined ? undefined : hours * 60)
    const day: HealthDay = {
      date,
      steps: inRange(pick(o, ALIASES.steps), CHECKIN_LIMITS.steps),
      water_ml: inRange(pick(o, ALIASES.water_ml), CHECKIN_LIMITS.water_ml),
      resting_hr: inRange(pick(o, ALIASES.resting_hr), CHECKIN_LIMITS.resting_hr),
      hrv_ms: inRange(pick(o, ALIASES.hrv_ms), CHECKIN_LIMITS.hrv_ms),
      sleep_min: inRange(minutes, { min: 0, max: CHECKIN_LIMITS.sleep_hours.max * 60, int: true }),
      weight_kg: inRange(pick(o, ALIASES.weight_kg), MEASUREMENT_LIMITS.weight_kg),
    }
    for (const k of Object.keys(day) as (keyof HealthDay)[]) if (day[k] === undefined) delete day[k]
    if (Object.keys(day).length === 1) {
      skipped++
      continue
    }
    // the same date twice: later values win field by field
    byDate.set(date, { ...byDate.get(date), ...day })
  }
  return { ok: true, days: [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)), skipped }
}

/** The calendar night before `date` (sleep logged for a day is the night that ended that morning). */
export const nightBefore = (date: string) => new Date(dayMs(date) - 864e5).toISOString().slice(0, 10)

/**
 * A CSV export (Health Connect / Health Sync / a spreadsheet) as the list of day objects `parseHealthPayload`
 * takes: the first row names the columns (our names or the aliases), separated by `,`, `;` or tabs. A
 * semicolon file may use decimal commas; a comma file can't (the comma separates columns).
 */
export function csvToObjects(text: string): Record<string, string>[] {
  const lines = text
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim())
  if (lines.length < 2) return []
  const sep = lines[0].includes('\t') ? '\t' : lines[0].includes(';') ? ';' : ','
  const cells = (l: string) => l.split(sep).map((c) => c.trim().replace(/^"(.*)"$/, '$1'))
  const head = cells(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, '_'))
  return lines.slice(1).map((l) => {
    const row = cells(l)
    return Object.fromEntries(head.map((h, i) => [h, row[i] ?? '']))
  })
}
