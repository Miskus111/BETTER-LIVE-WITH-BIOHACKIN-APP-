import { getLocale, getTranslations } from 'next-intl/server'
import { LoadWarning } from '@/components/app/LoadWarning'
import { HistoryView } from '@/components/train/HistoryView'
import { requireAppUser } from '@/lib/auth'
import { EXERCISE_BY_SLUG } from '@/data/exercises'
import { setsPerMuscle, type LoggedSet } from '@/lib/train/strength'
import { workoutCards, type HistorySet, type HistoryWorkout } from '@/lib/train/history'
import { allRows } from '@/lib/supabase/all-rows'
import { milestones } from '@/lib/train/milestones'
import { isoDaysAgo } from '@/lib/dates'
import { ageFrom } from '@/lib/eat/targets'
import { zoneOf } from '@/lib/train/sport'

export async function generateMetadata() {
  const t = await getTranslations('train')
  return { title: t('history') }
}

type Db = { from: (t: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any

export default async function HistoryPage() {
  const { supabase, profile } = await requireAppUser()
  const db = supabase as unknown as Db
  const t = await getTranslations('train')
  const sp = await getTranslations('sports')
  const locale = (await getLocale()) as 'cs' | 'en'
  const weekAgo = isoDaysAgo(7)
  const nl = locale === 'en' ? 'en' : 'cs-CZ'
  const age = profile?.birth_date ? ageFrom(profile.birth_date) : null

  const loaded = await Promise.all([
    db
      .from('workouts')
      .select('id, name, started_at, finished_at')
      .order('started_at', { ascending: false })
      .limit(30),
    db.from('personal_records').select('exercise_id, kind, value, achieved_at'),
    db
      .from('sport_sessions')
      .select('id, sport, started_at, duration_min, distance_km, avg_hr, rpe')
      .order('started_at', { ascending: false })
      .limit(20),
    db.from('exercises').select('id, slug').is('owner_id', null),
    // counts only, for the milestone badges
    db.from('workouts').select('id', { count: 'exact', head: true }),
    db.from('body_measurements').select('id', { count: 'exact', head: true }).not('weight_kg', 'is', null),
  ])
  const [{ data: workouts }, { data: prs }, { data: sports }, { data: ex }, workoutCount, weighInCount] =
    loaded
  const list = (workouts ?? []) as HistoryWorkout[]
  // every set of the listed workouts (an active lifter logs more than the API's 1000 rows per request)
  const setsRead = list.length
    ? await allRows<HistorySet>((from, to) =>
        db
          .from('workout_sets')
          .select('workout_id, exercise_id, reps, weight_kg, set_type')
          .in(
            'workout_id',
            list.map((w) => w.id),
          )
          .order('id', { ascending: true })
          .range(from, to),
      )
    : { data: [] as HistorySet[], error: null }
  // a failed read must not look like "no data"
  const loadFailed = loaded.some((r: { error: unknown }) => r.error) || Boolean(setsRead.error)
  const slugById: Record<string, string> = Object.fromEntries(
    (ex ?? []).map((r: { id: string; slug: string }) => [r.id, r.slug]),
  )
  const exerciseName = Object.fromEntries(
    Object.entries(slugById).map(([id, slug]) => [id, EXERCISE_BY_SLUG[slug]?.name[locale] ?? '—']),
  )

  const cards = workoutCards(list, setsRead.data, prs ?? [])
  const thisWeek = cards.filter((c) => Date.parse(c.startedAt) >= Date.parse(weekAgo))
  const weekIds = new Set(thisWeek.map((c) => c.id))
  const logged: LoggedSet[] = setsRead.data
    .filter((s) => weekIds.has(s.workout_id))
    .map((s) => ({
      exercise: slugById[s.exercise_id],
      reps: s.reps ?? 0,
      weightKg: Number(s.weight_kg ?? 0),
      type: s.set_type,
      completed: true,
    }))
  const perMuscle = setsPerMuscle(logged, (slug) => {
    const e = EXERCISE_BY_SLUG[slug]
    return e && { primary: e.primary, secondary: e.secondary }
  })

  const prByExercise = new Map<string, Record<string, number>>()
  for (const p of prs ?? []) {
    const cur = prByExercise.get(p.exercise_id) ?? {}
    cur[p.kind] = Number(p.value)
    prByExercise.set(p.exercise_id, cur)
  }
  const records = [...prByExercise]
    .filter(([id]) => slugById[id])
    .map(([id, r]) => ({
      slug: slugById[id],
      name: exerciseName[id],
      e1rm: r.e1rm ?? null,
      maxWeight: r.max_weight ?? null,
      maxReps: r.max_reps ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, nl))

  const fmt = (d: string) =>
    new Date(d).toLocaleDateString(locale === 'cs' ? 'cs-CZ' : 'en-GB', { day: 'numeric', month: 'short' })
  const sportRows = (
    (sports ?? []) as {
      id: string
      sport: string
      started_at: string
      duration_min: number
      distance_km: number | null
      avg_hr: number | null
    }[]
  ).map((s) => {
    const zone = zoneOf(s.avg_hr, age)
    return {
      id: s.id,
      // the stored key ("running") in the reader's language
      label: sp.has(s.sport) ? sp(s.sport) : s.sport,
      detail:
        `${fmt(s.started_at)} · ${s.duration_min} min` +
        (s.distance_km ? ` · ${Number(s.distance_km).toLocaleString(nl)} km` : '') +
        (s.avg_hr ? ` · ${t('avgHrShort', { hr: s.avg_hr })}` : '') +
        (zone ? ` · ${t('hrZone', { zone })}` : ''),
    }
  })

  return (
    <>
      <LoadWarning failed={loadFailed} />
      <HistoryView
        cards={cards}
        exerciseName={exerciseName}
        week={{
          workouts: thisWeek.length,
          sets: thisWeek.reduce((n, c) => n + c.sets, 0),
          volumeKg: thisWeek.reduce((n, c) => n + c.volumeKg, 0),
        }}
        perMuscle={perMuscle}
        records={records}
        sports={sportRows}
        milestones={milestones({
          workouts: workoutCount.count ?? 0,
          records: prByExercise.size,
          weighIns: weighInCount.count ?? 0,
        })}
      />
    </>
  )
}
