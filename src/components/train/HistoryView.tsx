import Link from '@/components/ui/Link'
import { useLocale, useTranslations } from 'next-intl'
import { ArrowLeft, Clock, Dumbbell, Layers, Trophy } from 'lucide-react'
import { MuscleSetsChartLazy } from '@/components/train/MuscleSetsChartLazy'
import type { WorkoutCard } from '@/lib/train/history'
import type { Milestone } from '@/lib/train/milestones'
import { cx } from '@/lib/format'
import { ShareButton } from '@/components/ui/ShareButton'

export interface HistoryRecordRow {
  slug: string
  name: string
  e1rm: number | null
  maxWeight: number | null
  maxReps: number | null
}
export interface HistorySportRow {
  id: string
  label: string
  detail: string
}

/** Training history: this week in numbers, workout cards, personal records and sport sessions. */
export function HistoryView({
  cards,
  exerciseName,
  week,
  perMuscle,
  records,
  sports,
  milestones = [],
}: {
  cards: WorkoutCard[]
  /** exercise id → name in the reader's language */
  exerciseName: Record<string, string>
  week: { workouts: number; sets: number; volumeKg: number }
  perMuscle: Record<string, number>
  records: HistoryRecordRow[]
  sports: HistorySportRow[]
  /** badges from counts of workouts, records and weigh-ins */
  milestones?: Milestone[]
}) {
  const t = useTranslations('train')
  const locale = useLocale() === 'en' ? 'en' : 'cs-CZ'
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })
  const day = (iso: string) =>
    new Date(iso).toLocaleDateString(locale === 'en' ? 'en-GB' : 'cs-CZ', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'Europe/Prague',
    })

  return (
    <div className="space-y-10">
      <div>
        <Link
          href="/train"
          className="text-subtle hover:text-fg inline-flex items-center gap-1.5 text-[14px]"
        >
          <ArrowLeft size={15} aria-hidden /> {t('title')}
        </Link>
        <h1 className="display mt-2 text-[34px] md:text-[44px]">{t('history')}</h1>
      </div>

      {milestones.length > 0 && (
        <section aria-labelledby="h-milestones">
          <h2 id="h-milestones" className="eyebrow mb-3">
            {t('milestonesTitle')}
          </h2>
          <ul className="grid gap-2 sm:grid-cols-3 sm:gap-3" data-testid="milestones">
            {milestones.map((m) => (
              <li
                key={m.kind}
                className="card flex items-center gap-3 p-4"
                data-testid={`milestone-${m.kind}`}
              >
                <span
                  className={cx(
                    'grid size-12 shrink-0 place-items-center rounded-2xl',
                    m.earned ? 'bg-volt text-[#0c1400]' : 'text-subtle bg-white/[0.06]',
                  )}
                >
                  <Trophy size={22} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="text-subtle block text-[12.5px]">{t(`milestone_${m.kind}`)}</span>
                  <span className="stat-num block text-[22px] leading-tight">{m.value}</span>
                  <span className="text-subtle block truncate text-[12px]">
                    {m.next === null
                      ? t('milestoneAll')
                      : m.earned
                        ? t('milestoneNext', { earned: m.earned, next: m.next })
                        : t('milestoneNone')}
                  </span>
                  {m.next !== null && (
                    <span
                      className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-white/[0.07]"
                      aria-hidden
                    >
                      <span
                        className="bg-volt block h-full rounded-full"
                        style={{ width: `${Math.min(100, (m.value / m.next) * 100)}%` }}
                      />
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="h-week">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="h-week" className="eyebrow">
            {t('thisWeek')}
          </h2>
          {week.workouts > 0 && (
            <ShareButton
              className="!px-3 !py-1.5 text-[13px]"
              title={t('shareWeekTitle')}
              text={t('shareWeek', {
                workouts: week.workouts,
                sets: week.sets,
                volume: nf.format(Math.round(week.volumeKg)),
              })}
            />
          )}
        </div>
        <dl className="grid grid-cols-3 gap-2 sm:gap-3" data-testid="history-week">
          {(
            [
              [t('historyWorkouts'), String(week.workouts), ''],
              [t('setsDone'), String(week.sets), ''],
              [t('volume'), nf.format(Math.round(week.volumeKg)), 'kg'],
            ] as const
          ).map(([label, value, unit]) => (
            <div key={label} className="card px-3 py-3 sm:px-4">
              <dt className="text-subtle truncate text-[12px]">{label}</dt>
              <dd className="stat-num mt-1 truncate text-[24px]">
                {value}
                {unit && (
                  <span className="text-subtle ml-1 text-[12px] font-normal tracking-normal">{unit}</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
        <h3 className="text-subtle mt-5 mb-2 text-[13px]">{t('setsPerMuscle')}</h3>
        {Object.keys(perMuscle).length ? (
          <MuscleSetsChartLazy data={perMuscle} />
        ) : (
          <p className="text-muted text-[14px]">{t('noHistory')}</p>
        )}
      </section>

      <section aria-labelledby="h-workouts">
        <h2 id="h-workouts" className="eyebrow mb-3">
          {t('historyWorkouts')}
        </h2>
        {cards.length === 0 ? (
          <p className="text-muted border-line rounded-2xl border border-dashed p-6 text-[14.5px]">
            {t('noHistory')}
          </p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2" data-testid="history-list">
            {cards.map((c) => {
              const names = c.exercises.map((id) => exerciseName[id] ?? '—')
              return (
                <li key={c.id} className="card p-4" data-testid="history-workout">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[16px] font-semibold">{c.name}</p>
                      <p className="text-subtle text-[13px] first-letter:uppercase">{day(c.startedAt)}</p>
                    </div>
                    {c.records > 0 && (
                      <span
                        className="bg-volt inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-bold text-[#0c1400]"
                        data-testid="history-records"
                      >
                        <Trophy size={13} aria-hidden /> {t('historyRecords', { count: c.records })}
                      </span>
                    )}
                  </div>
                  <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13.5px]">
                    {c.minutes !== null && (
                      <li className="flex items-center gap-1.5">
                        <Clock size={14} className="text-subtle" aria-hidden />
                        <span className="stat-num">{c.minutes}</span> min
                      </li>
                    )}
                    <li className="flex items-center gap-1.5">
                      <Dumbbell size={14} className="text-subtle" aria-hidden />
                      <span className="stat-num">{nf.format(Math.round(c.volumeKg))}</span> kg
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Layers size={14} className="text-subtle" aria-hidden />
                      {t('historySets', { count: c.sets })}
                    </li>
                  </ul>
                  {names.length > 0 && (
                    <p className="text-muted mt-2 line-clamp-2 text-[13px]">
                      {names.slice(0, 4).join(' · ')}
                      {names.length > 4 && ` +${names.length - 4}`}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section id="prs" className="scroll-mt-20" aria-labelledby="h-prs">
        <h2 id="h-prs" className="eyebrow mb-3">
          {t('prs')}
        </h2>
        {records.length === 0 ? (
          <p className="text-muted">{t('noHistory')}</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2" data-testid="history-prs">
            {records.map((r) => (
              <li key={r.slug}>
                <Link
                  href={`/train/exercises/${r.slug}`}
                  className="card hover:border-volt/40 flex items-center gap-3 p-3.5 transition"
                >
                  <Trophy size={18} className="text-volt shrink-0" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-medium">{r.name}</span>
                    <span className="text-subtle block text-[12.5px]">
                      {t('e1rm')} <span className="stat-num text-fg">{r.e1rm ?? '—'} kg</span> ·{' '}
                      {t('maxWeight')} <span className="stat-num text-fg">{r.maxWeight ?? '—'} kg</span> ·{' '}
                      {t('maxReps')} <span className="stat-num text-fg">{r.maxReps ?? '—'}</span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {sports.length > 0 && (
        <section aria-labelledby="h-sport">
          <h2 id="h-sport" className="eyebrow mb-3">
            {t('historySport')}
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {sports.map((s) => (
              <li key={s.id} className="card flex flex-wrap justify-between gap-x-3 gap-y-1 p-3.5">
                <span className="font-medium">{s.label}</span>
                <span className="text-subtle text-[13px]">{s.detail}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
