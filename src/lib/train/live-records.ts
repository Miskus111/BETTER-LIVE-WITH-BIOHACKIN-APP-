import type { QueuedWorkout, SessionSet } from './session-store'
import { newRecords, personalRecords, type LoggedSet, type PRs } from './strength'

/**
 * Which finished sets of an exercise beat the all-time record, set by set in order (a second heavier set the same
 * day is a record again). Only weight and estimated 1RM count: "more reps with less weight" would light up on most
 * back-off sets. Without known history (offline, or a first time) nothing is flagged: we can't tell.
 */
export function recordSetIds(best: PRs | undefined, slug: string, sets: SessionSet[]): Set<string> {
  const out = new Set<string>()
  if (!best) return out
  let prev = best
  for (const x of sets) {
    if (!x.done || x.weightKg === null || x.reps === null) continue
    const logged: LoggedSet = {
      exercise: slug,
      weightKg: x.weightKg,
      reps: x.reps,
      type: x.type,
      completed: true,
    }
    if (newRecords(prev, logged).some((k) => k === 'e1rm' || k === 'maxWeight')) out.add(x.id)
    const now = personalRecords([logged])
    prev = {
      e1rm: Math.max(prev.e1rm, now.e1rm),
      maxWeight: Math.max(prev.maxWeight, now.maxWeight),
      maxReps: Math.max(prev.maxReps, now.maxReps),
      maxVolume: Math.max(prev.maxVolume, now.maxVolume),
    }
  }
  return out
}

/** Rows of personal_records (kind, value, exercise slug) → best values per exercise slug. */
export function recordsBySlug(
  rows: { kind: string; value: number | string; exercises: { slug: string } | null }[],
) {
  const out: Record<string, PRs> = {}
  const key = { e1rm: 'e1rm', max_weight: 'maxWeight', max_reps: 'maxReps', max_volume: 'maxVolume' } as const
  for (const r of rows) {
    const slug = r.exercises?.slug
    const k = key[r.kind as keyof typeof key]
    if (!slug || !k) continue
    out[slug] ??= { e1rm: 0, maxWeight: 0, maxReps: 0, maxVolume: 0 }
    out[slug][k] = Math.max(out[slug][k], Number(r.value))
  }
  return out
}

/**
 * Database records plus the bests of workouts still waiting to sync (logged offline, or finished moments ago), so a
 * set isn't celebrated as a record when a queued workout already beat it. Only exercises the database knows get
 * merged: a first-ever exercise stays without a baseline (see recordSetIds).
 */
export function withQueued(records: Record<string, PRs>, queue: QueuedWorkout[]): Record<string, PRs> {
  const out: Record<string, PRs> = { ...records }
  for (const w of queue) {
    if (w.synced) continue
    for (const e of w.exercises) {
      const base = out[e.slug]
      if (!base) continue
      const sets: LoggedSet[] = e.sets
        .filter((x) => x.done && x.weightKg !== null && x.reps !== null)
        .map((x) => ({
          exercise: e.slug,
          weightKg: x.weightKg!,
          reps: x.reps!,
          type: x.type,
          completed: true,
        }))
      const b = personalRecords(sets)
      out[e.slug] = {
        e1rm: Math.max(base.e1rm, b.e1rm),
        maxWeight: Math.max(base.maxWeight, b.maxWeight),
        maxReps: Math.max(base.maxReps, b.maxReps),
        maxVolume: Math.max(base.maxVolume, b.maxVolume),
      }
    }
  }
  return out
}
