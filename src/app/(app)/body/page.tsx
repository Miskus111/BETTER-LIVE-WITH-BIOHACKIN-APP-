import { getTranslations } from 'next-intl/server'
import { LoadWarning } from '@/components/app/LoadWarning'
import { BodyHub } from '@/components/body/BodyHub'
import { requireAppUser } from '@/lib/auth'
import { bodySummary } from '@/lib/body/summary'

type Db = { from: (t: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any

export async function generateMetadata() {
  const t = await getTranslations('nav')
  return { title: t('body') }
}

/** Body tab: the user's own body data at a glance. The interactive anatomy is educational and lives on the website. */
export default async function BodyPage() {
  const s = await requireAppUser()
  const db = s.supabase as unknown as Db
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' })
  const since = new Date(Date.parse(`${today}T00:00:00Z`) - 75 * 864e5).toISOString().slice(0, 10)
  const loaded = await Promise.all([
    // 75 days cover the 30-day change (with its half-window fallback) and the 4-week rate
    db
      .from('body_measurements')
      .select('measured_at, weight_kg')
      .gte('measured_at', since)
      .not('weight_kg', 'is', null)
      .order('measured_at', { ascending: false }) // newest first: a limit must never drop the latest weigh-ins
      .limit(500),
    db.from('progress_photos').select('taken_at').order('taken_at', { ascending: false }).limit(1000),
  ])
  const [{ data: rows }, { data: photos }] = loaded
  const loadFailed = loaded.some((r: { error: unknown }) => r.error)
  const summary = bodySummary(
    (rows ?? []).map((r: { measured_at: string; weight_kg: number }) => ({
      date: r.measured_at,
      weightKg: Number(r.weight_kg),
    })),
    (photos ?? []).map((p: { taken_at: string }) => p.taken_at),
    today,
  )
  return (
    <>
      <LoadWarning failed={loadFailed} />
      <BodyHub summary={summary} />
    </>
  )
}
