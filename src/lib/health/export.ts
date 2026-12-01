/** One day from the app, shaped for an automation that writes it to Apple Health / Health Connect. */
export interface HealthExport {
  date: string
  workouts: {
    name: string
    kind: 'strength' | string
    start: string
    end: string | null
    minutes: number | null
  }[]
  nutrition: { kcal: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number }
  water_ml: number | null
}

const r1 = (v: number) => Math.round(v * 10) / 10
const minutes = (start: string, end: string | null) =>
  end ? Math.max(0, Math.round((Date.parse(end) - Date.parse(start)) / 60000)) : null

export function buildHealthExport(d: {
  date: string
  workouts: { name: string; started_at: string; finished_at: string | null }[]
  sports: { sport: string; started_at: string; duration_min: number | null }[]
  food: {
    kcal: number | string
    protein_g: number | string
    carbs_g: number | string
    fat_g: number | string
    fiber_g: number | string
  }[]
  water_ml: number | null
}): HealthExport {
  const sum = (k: keyof (typeof d.food)[number]) => r1(d.food.reduce((s, f) => s + Number(f[k] ?? 0), 0))
  const workouts = [
    ...d.workouts.map((w) => ({
      name: w.name,
      kind: 'strength',
      start: w.started_at,
      end: w.finished_at,
      minutes: minutes(w.started_at, w.finished_at),
    })),
    ...d.sports.map((s) => ({
      name: s.sport,
      kind: s.sport,
      start: s.started_at,
      end: s.duration_min ? new Date(Date.parse(s.started_at) + s.duration_min * 60000).toISOString() : null,
      minutes: s.duration_min,
    })),
  ].sort((a, b) => a.start.localeCompare(b.start))
  return {
    date: d.date,
    workouts,
    nutrition: {
      kcal: Math.round(sum('kcal')),
      protein_g: sum('protein_g'),
      carbs_g: sum('carbs_g'),
      fat_g: sum('fat_g'),
      fiber_g: sum('fiber_g'),
    },
    water_ml: d.water_ml,
  }
}
