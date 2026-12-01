/** Badge thresholds per kind: counts the person reaches by using the app, no extra data stored. */
export const MILESTONES = {
  workouts: [1, 5, 10, 25, 50, 100, 250, 500],
  records: [1, 5, 10, 25, 50],
  weighIns: [1, 7, 30, 100, 365],
} as const

export type MilestoneKind = keyof typeof MILESTONES

export interface Milestone {
  kind: MilestoneKind
  /** the highest threshold reached, or null before the first one */
  earned: number | null
  /** the next threshold, or null when all are reached */
  next: number | null
  value: number
}

/** For each kind: the badge already earned and the next one to aim for. */
export function milestones(counts: Record<MilestoneKind, number>): Milestone[] {
  return (Object.keys(MILESTONES) as MilestoneKind[]).map((kind) => {
    const value = Math.max(0, Math.floor(counts[kind] ?? 0))
    const steps: readonly number[] = MILESTONES[kind]
    const reached = steps.filter((s) => value >= s)
    return {
      kind,
      value,
      earned: reached.length ? reached[reached.length - 1] : null,
      next: steps.find((s) => value < s) ?? null,
    }
  })
}

/** The badge closest to being earned (largest share of the way to its threshold), or null when all are earned. */
export function nextMilestone(list: Milestone[]): Milestone | null {
  const open = list.filter((m) => m.next !== null)
  if (!open.length) return null
  return open.reduce((a, b) => (b.value / b.next! > a.value / a.next! ? b : a))
}
