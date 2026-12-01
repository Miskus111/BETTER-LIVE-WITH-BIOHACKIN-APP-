'use client'

import Link from '@/components/ui/Link'
import { useRouter } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { BookOpen, CheckCircle2, CloudOff, History, LineChart, Play } from 'lucide-react'
import { useSession } from '@/lib/train/session-store'
import { syncQueue } from '@/lib/train/sync'
import { useHydrated } from '@/lib/useHydrated'
import { EXERCISES } from '@/data/exercises'
import { TEMPLATES } from '@/data/exercises/templates'
import { ProBadge } from '@/components/app/ProBadge'
import type { TemplateFit } from '@/lib/train/template-fit'
import { lastFinished, workoutSummary } from '@/lib/train/summary'
import { toLb } from '@/lib/train/strength'
import { ShareButton } from '@/components/ui/ShareButton'

export function TrainHome({
  finished,
  base = '/train',
  fit,
}: {
  finished: boolean
  base?: string
  /** templates ranked for this person's equipment and sport (authored order when missing) */
  fit?: TemplateFit[]
}) {
  const t = useTranslations('train')
  const locale = useLocale() === 'en' ? 'en' : 'cs'
  const router = useRouter()
  const hydrated = useHydrated()
  const { active, queue, start, units } = useSession()
  const [syncMsg, setSyncMsg] = useState<string | null>(null)

  // retry pending uploads on load and whenever the device comes back online
  useEffect(() => {
    const run = () =>
      syncQueue().then((r) => {
        if (r.failed) setSyncMsg(t('syncError'))
      })
    run()
    window.addEventListener('online', run)
    return () => window.removeEventListener('online', run)
  }, [t])

  const pending = hydrated ? queue.filter((w) => !w.synced) : []
  const done = hydrated ? lastFinished(queue) : null

  return (
    <div>
      <h1 className="display text-[34px] md:text-[44px]">{t('title')}</h1>
      {finished && <FinishedCard summary={done ? workoutSummary(done) : null} lb={units === 'lb'} />}
      {pending.length > 0 && (
        <p
          className="border-warn/30 bg-warn/[0.06] mt-4 flex gap-2 rounded-xl border p-3 text-[14.5px]"
          role="status"
        >
          <CloudOff size={17} className="text-warn mt-0.5 shrink-0" aria-hidden />
          {t('pending')}: {pending.length} {syncMsg && `· ${syncMsg} (${pending[0].error ?? ''})`}
        </p>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {hydrated && active ? (
          <Link href={`${base}/session`} className="btn btn-primary !py-3" data-testid="resume-workout">
            <Play size={17} aria-hidden /> {t('resume')}
          </Link>
        ) : (
          <button
            type="button"
            className="btn btn-primary !py-3"
            data-testid="start-workout"
            onClick={() => {
              start()
              router.push(`${base}/session`)
            }}
          >
            <Play size={17} aria-hidden /> {t('start')}
          </button>
        )}
        <Link href="/train/sport" className="btn btn-ghost !py-3">
          {t('sport')}
        </Link>
      </div>

      <nav className="mt-6 grid grid-cols-3 gap-2 sm:gap-3" aria-label={t('library')}>
        <Link
          href="/train/exercises"
          className="card hover:border-volt/40 flex flex-col items-center gap-1.5 p-3 text-center text-[13.5px] sm:flex-row sm:gap-3 sm:p-4 sm:text-left sm:text-[15px]"
        >
          <BookOpen size={19} className="text-volt" aria-hidden />
          <span>
            {t('library')} <span className="text-subtle font-mono text-[12px]">({EXERCISES.length})</span>
          </span>
        </Link>
        <Link
          href="/train/history"
          className="card hover:border-volt/40 flex flex-col items-center gap-1.5 p-3 text-center text-[13.5px] sm:flex-row sm:gap-3 sm:p-4 sm:text-left sm:text-[15px]"
        >
          <History size={19} className="text-volt" aria-hidden /> {t('history')}
        </Link>
        <Link
          href="/train/progress"
          className="card hover:border-volt/40 flex flex-col items-center gap-1.5 p-3 text-center text-[13.5px] sm:flex-row sm:gap-3 sm:p-4 sm:text-left sm:text-[15px]"
        >
          <LineChart size={19} className="text-volt" aria-hidden />
          <span>
            {t('progress')} <ProBadge className="align-middle" />
          </span>
        </Link>
      </nav>
      <section className="mt-8">
        <h2 className="eyebrow mb-3">{t('templates')}</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            fit ??
            TEMPLATES.map((x) => ({ id: x.id, doable: null, total: x.exercises.length, forSport: false }))
          ).map((f) => {
            const tpl = TEMPLATES.find((x) => x.id === f.id)!
            return (
              <li key={tpl.id} data-testid={`template-${tpl.id}`}>
                <button
                  type="button"
                  disabled={hydrated && !!active}
                  onClick={() => {
                    start(tpl.name[locale], tpl.exercises)
                    router.push(`${base}/session`)
                  }}
                  className="card hover:border-volt/40 h-full w-full p-4 text-left transition disabled:opacity-50"
                >
                  <span className="block text-[16px] font-bold tracking-tight">{tpl.name[locale]}</span>
                  <span className="text-subtle mt-1 block text-[13px]">{tpl.description[locale]}</span>
                  <span className="bg-volt/10 text-volt mt-3 inline-block rounded-full px-2.5 py-0.5 text-[12px] font-semibold">
                    {tpl.exercises.length} {t('exercises')}
                  </span>
                  {f.forSport && (
                    <span className="text-bio mt-1 block text-[12.5px]">{t('forYourSport')}</span>
                  )}
                  {f.doable !== null && f.doable < f.total && (
                    <span className="text-subtle mt-1 block text-[12.5px]">
                      {t('templateFit', { n: f.doable, total: f.total })}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

/** After Finish: the saved message, with the workout's time, volume, sets and exercises as big numbers. */
function FinishedCard({ summary, lb }: { summary: ReturnType<typeof workoutSummary> | null; lb: boolean }) {
  const t = useTranslations('train')
  const locale = useLocale() === 'en' ? 'en' : 'cs-CZ'
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 })
  return (
    <section
      className="border-volt/40 bg-volt/[0.06] mt-4 rounded-3xl border p-4"
      role="status"
      data-testid="workout-finished"
    >
      <p className="flex items-center gap-2 text-[15px] font-semibold">
        <CheckCircle2 size={18} className="text-volt shrink-0" aria-hidden /> {t('saved')}
      </p>
      {summary && (
        <>
          {summary.name && <p className="text-muted mt-1 text-[14px]">{summary.name}</p>}
          <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="workout-summary">
            {(
              [
                [t('summaryTime'), nf.format(summary.minutes), 'min'],
                [t('volume'), nf.format(lb ? toLb(summary.volumeKg) : summary.volumeKg), lb ? 'lb' : 'kg'],
                [t('setsDone'), String(summary.sets), ''],
                [t('summaryExercises'), String(summary.exercises), ''],
              ] as const
            ).map(([label, value, unit]) => (
              <div key={label} className="card px-3 py-2.5">
                <dt className="text-subtle truncate text-[12px]">{label}</dt>
                <dd className="stat-num mt-1 truncate text-[22px]">
                  {value}
                  {unit && (
                    <span className="text-subtle ml-1 text-[12px] font-normal tracking-normal">{unit}</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <ShareButton
            className="mt-3"
            title={t('shareWorkoutTitle')}
            text={t('shareWorkout', {
              name: summary.name || t('defaultName'),
              minutes: summary.minutes,
              volume: `${nf.format(lb ? toLb(summary.volumeKg) : summary.volumeKg)} ${lb ? 'lb' : 'kg'}`,
              sets: summary.sets,
              exercises: summary.exercises,
            })}
          />
        </>
      )}
    </section>
  )
}
