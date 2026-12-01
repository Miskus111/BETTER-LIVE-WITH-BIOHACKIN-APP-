import { getTranslations } from 'next-intl/server'
import { HeartPulse } from 'lucide-react'
import { LoadWarning } from '@/components/app/LoadWarning'
import { requireAppUser } from '@/lib/auth'
import { ROUTINES } from '@/data/mobility'
import { painTrend, type Region } from '@/lib/pain/red-flags'
import { PainMap } from '@/components/mobility/PainMap'
import { PainChartLazy } from '@/components/mobility/PainChartLazy'
import { RoutineList } from '@/components/mobility/RoutineList'
import { rankRoutines } from '@/lib/pain/routine-fit'

export async function generateMetadata() {
  const t = await getTranslations('nav')
  return { title: t('mobility') }
}

type Db = { from: (t: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any

export default async function MobilityPage() {
  const { supabase, user } = await requireAppUser()
  const t = await getTranslations('mob')
  const db = supabase as unknown as Db
  const loaded = await Promise.all([
    // the newest 500 (ascending + limit would keep the oldest), put back in date order below
    db
      .from('pain_reports')
      .select('region, score, reported_at, red_flags')
      .order('reported_at', { ascending: false })
      .limit(500),
    db.from('preferences').select('sports, work_pattern, pain_areas').eq('user_id', user.id).maybeSingle(),
  ])
  const [{ data }, { data: prefs }] = loaded
  // a failed read must not look like "no data"
  const loadFailed = loaded.some((r: { error: unknown }) => r.error)
  const { routines, forYou } = rankRoutines(ROUTINES, {
    sports: prefs?.sports ?? [],
    workPattern: prefs?.work_pattern ?? null,
    painAreas: prefs?.pain_areas ?? [],
  })
  const reports = ((data ?? []) as { region: Region; score: number; reported_at: string }[]).slice().reverse()
  const latest: Partial<Record<Region, number>> = {}
  const byRegion: Partial<Record<Region, number[]>> = {}
  for (const r of reports) {
    latest[r.region] = r.score
    ;(byRegion[r.region] ??= []).push(r.score) // reports come oldest first
  }
  const trend = Object.fromEntries(
    Object.entries(byRegion).map(([region, scores]) => [region, painTrend(scores)]),
  ) as Partial<Record<Region, number | null>>

  return (
    <div className="space-y-12">
      <div>
        <h1 className="display text-[34px] md:text-[44px]">{t('title')}</h1>
        <LoadWarning failed={loadFailed} />
        <a
          href="#pain"
          className="card hover:border-volt/40 mt-5 flex items-center gap-3 p-4 text-[15px] transition"
        >
          <HeartPulse size={20} className="text-warn shrink-0" aria-hidden />
          <span className="flex-1">{t('painJump')}</span>
          <span className="text-cyan" aria-hidden>
            →
          </span>
        </a>
      </div>

      <RoutineList routines={routines} forYou={forYou} />

      <section id="pain">
        <h2 className="eyebrow mb-4">{t('pain')}</h2>
        <PainMap latest={latest} trend={trend} />
      </section>

      <section>
        <h2 className="eyebrow mb-4">{t('history')}</h2>
        <PainChartLazy reports={reports} />
      </section>
    </div>
  )
}
