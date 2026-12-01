import { getTranslations } from 'next-intl/server'
import { LoadWarning } from '@/components/app/LoadWarning'
import { ReportView } from '@/components/body/ReportView'
import { requireAppUser } from '@/lib/auth'
import { buildReport } from '@/lib/report'
import { pragueDay, pragueMidnight } from '@/lib/dates'

type Db = { from: (t: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any

export async function generateMetadata() {
  const t = await getTranslations('report')
  return { title: t('title') }
}

/** The last 30 days on one page, for a doctor or coach (print / PDF / share). */
export default async function ReportPage() {
  const s = await requireAppUser()
  const db = s.supabase as unknown as Db
  const today = pragueDay(new Date())
  const day = (n: number) => new Date(Date.parse(`${today}T00:00:00Z`) - n * 864e5).toISOString().slice(0, 10)
  const since = pragueMidnight(day(29)).toISOString()
  const loaded = await Promise.all([
    db
      .from('body_measurements')
      .select('measured_at, weight_kg')
      .not('weight_kg', 'is', null)
      .gte('measured_at', day(75))
      .order('measured_at', { ascending: false })
      .limit(500),
    db.from('sleep_logs').select('night_of, duration_min').gte('night_of', day(31)),
    db
      .from('recovery_logs')
      .select('logged_on, steps, resting_hr, hrv_ms, water_ml')
      .gte('logged_on', day(30)),
    db.from('workouts').select('started_at, finished_at').gte('started_at', since).limit(500),
    db.from('sport_sessions').select('duration_min').gte('started_at', since).limit(500),
    db
      .from('lab_values')
      .select('marker, value, unit, flag, taken_on')
      .eq('confirmed', true)
      .order('taken_on', { ascending: false })
      .limit(500),
    db.from('user_supplements').select('supplements(slug)').eq('active', true),
  ])
  const [bw, sleep, rec, workouts, sports, labs, supps] = loaded
  const report = buildReport({
    today,
    weighIns: (bw.data ?? []).map((r: { measured_at: string; weight_kg: number }) => ({
      date: r.measured_at,
      weightKg: Number(r.weight_kg),
    })),
    sleep: sleep.data ?? [],
    recovery: rec.data ?? [],
    workouts: workouts.data ?? [],
    sports: sports.data ?? [],
    labs: labs.data ?? [],
    supplements: (supps.data ?? [])
      .map((r: { supplements: { slug: string } | null }) => r.supplements?.slug)
      .filter((x: string | undefined): x is string => Boolean(x)),
  })
  return (
    <>
      <LoadWarning failed={loaded.some((r: { error: unknown }) => r.error)} />
      <ReportView report={report} name={s.profile?.display_name ?? ''} />
    </>
  )
}
