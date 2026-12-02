import { getTranslations } from 'next-intl/server'
import { LoadWarning } from '@/components/app/LoadWarning'
import { RecoveryView } from '@/components/body/RecoveryView'
import { requireAppUser } from '@/lib/auth'
import { recoveryHistory } from '@/lib/body/recovery'
import { readiness } from '@/lib/today/readiness'
import { ReadinessCard } from '@/components/today/ReadinessCard'
import { getLocale } from 'next-intl/server'
import { pragueDay } from '@/lib/dates'

type Db = { from: (t: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any

export async function generateMetadata() {
  const t = await getTranslations('recovery')
  return { title: t('title') }
}

/** Sleep, steps, resting heart rate, HRV and water from the check-in and the Apple Health / Health Connect import. */
export default async function RecoveryPage() {
  const s = await requireAppUser()
  const db = s.supabase as unknown as Db
  const today = pragueDay(new Date())
  const since = new Date(Date.parse(`${today}T00:00:00Z`) - 31 * 864e5).toISOString().slice(0, 10)
  const loaded = await Promise.all([
    db.from('sleep_logs').select('night_of, duration_min').gte('night_of', since),
    db.from('recovery_logs').select('logged_on, steps, resting_hr, hrv_ms, water_ml').gte('logged_on', since),
  ])
  const [{ data: sleep }, { data: rec }] = loaded
  const { metrics } = recoveryHistory(sleep ?? [], rec ?? [], today)
  const ready = readiness(sleep ?? [], rec ?? [], today)
  return (
    <>
      <LoadWarning failed={loaded.some((r: { error: unknown }) => r.error)} />
      <RecoveryView
        metrics={metrics}
        connected={typeof s.user.app_metadata?.health_token_v === 'number'}
        readiness={
          ready && (
            <ReadinessCard r={ready} link={false} locale={(await getLocale()) === 'en' ? 'en' : 'cs'} />
          )
        }
      />
    </>
  )
}
