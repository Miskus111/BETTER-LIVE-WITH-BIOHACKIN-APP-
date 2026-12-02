import Link from '@/components/ui/Link'
import { getTranslations } from 'next-intl/server'
import { ArrowRight, Bot, Trophy, type LucideIcon } from 'lucide-react'
import type { Milestone } from '@/lib/train/milestones'
import type { ComponentProps } from 'react'
import { CheckIn } from '@/components/today/CheckIn'
import { LoadWarning } from '@/components/app/LoadWarning'
import type { BodyGuide } from '@/data/body-guides'
import { cx } from '@/lib/format'
import { readingMinutes } from '@/lib/today/reading'
import type { WeekMetric } from '@/lib/today/week'
import type { Ring, WeekDay } from '@/lib/today/rings'
import { GoalRings, TrainingWeek } from '@/components/today/GoalRings'
import { WaterCard } from '@/components/today/WaterCard'
import { SetupCard } from '@/components/today/SetupCard'
import { ReadinessCard } from '@/components/today/ReadinessCard'
import type { Readiness } from '@/lib/today/readiness'
import { ShareButton } from '@/components/ui/ShareButton'

export interface TodayCard {
  href: string
  icon: LucideIcon
  label: string
  value: string
  unit?: string
  sub?: string
  good?: boolean
  warn?: boolean
}

/** The Today screen itself, without data loading — so it can also be previewed with sample data. */
export async function TodayView({
  name,
  tip,
  cards,
  reading,
  today,
  checkIn,
  week = [],
  rings = [],
  trainingDays = [],
  streak = 0,
  water = null,
  badge = null,
  healthConnected = false,
  fromHealth = false,
  readiness = null,
  locale = 'cs',
  loadFailed = false,
}: {
  name: string
  tip: string
  cards: TodayCard[]
  reading: BodyGuide[]
  today: string
  checkIn: ComponentProps<typeof CheckIn>['initial']
  /** this week's averages from the daily check-in vs the week before */
  week?: WeekMetric[]
  /** today's goals as progress rings */
  rings?: Ring[]
  /** Monday–Sunday of this week with the days trained */
  trainingDays?: WeekDay[]
  /** consecutive days with a workout */
  streak?: number
  /** today's water and the daily goal (ml); null hides the card (no health consent) */
  water?: { ml: number | null; goal: number } | null
  /** the milestone badge closest to being earned */
  badge?: Milestone | null
  /** Apple Health / Health Connect import switched on */
  healthConnected?: boolean
  /** today's steps / water came from Apple Health / Health Connect */
  fromHealth?: boolean
  /** today's readiness from sleep, resting HR and HRV (null without enough data) */
  readiness?: Readiness | null
  locale?: 'cs' | 'en'
  /** some of today's data didn't load: warn, and keep the check-in from overwriting values it never saw */
  loadFailed?: boolean
}) {
  const t = await getTranslations('today')
  return (
    <div>
      <p className="eyebrow">{t('subtitle')}</p>
      <h1 className="display mt-2 text-[34px] md:text-[44px]">{t('greeting', { name })}</h1>
      <LoadWarning failed={loadFailed} />
      <SetupCard healthConnected={healthConnected} />

      {(rings.length > 0 || trainingDays.length > 0) && (
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {rings.length > 0 && <GoalRings rings={rings} locale={locale} fromHealth={fromHealth} />}
          {trainingDays.length > 0 && <TrainingWeek days={trainingDays} streak={streak} locale={locale} />}
        </div>
      )}
      {readiness && <ReadinessCard r={readiness} locale={locale} />}

      <div className={cx('mt-3 grid gap-3', water && 'md:grid-cols-2')}>
        {water && <WaterCard initialMl={water.ml} goalMl={water.goal} />}
        <section className="card flex gap-4 p-5" aria-label={t('coach')}>
          <Bot size={22} className="text-volt shrink-0" aria-hidden />
          <div>
            <p className="text-subtle font-mono text-[12px] uppercase">{t('coach')}</p>
            <p className="mt-1 text-[15px]" data-testid="today-tip">
              {tip}
            </p>
            <Link href="/coach" className="link mt-2 inline-block text-[14px]">
              {t('askCoach')} →
            </Link>
          </div>
        </section>
      </div>

      <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map((c) => (
          <li key={c.label}>
            <Link
              href={c.href}
              className="card hover:border-volt/40 flex h-full flex-col gap-3 p-4 transition"
            >
              <c.icon
                size={20}
                className={cx(c.warn ? 'text-warn' : c.good ? 'text-bio' : 'text-volt')}
                aria-hidden
              />
              <span>
                <span className="text-subtle block text-[13px]">{c.label}</span>
                <span className="stat-num mt-1 block text-[21px]">
                  {c.value}
                  {'unit' in c && c.unit && (
                    <span className="text-subtle ml-1.5 text-[12.5px] font-normal tracking-normal">
                      {c.unit}
                    </span>
                  )}
                </span>
                {c.sub && <span className="text-subtle block truncate text-[12.5px]">{c.sub}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {badge && badge.next !== null && (
        <Link
          href="/train/history"
          className="card hover:border-volt/40 mt-3 flex items-center gap-3 p-4 transition"
          data-testid="today-badge"
        >
          <span className="bg-volt/15 text-volt grid size-10 shrink-0 place-items-center rounded-2xl">
            <Trophy size={19} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="text-subtle block text-[12.5px]">{t('badgeNext')}</span>
            <span className="block text-[14.5px] font-semibold">
              {t('badgeLine', { kind: t(`badge_${badge.kind}`), value: badge.value, next: badge.next })}
            </span>
            <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-white/[0.07]" aria-hidden>
              <span
                className="bg-volt block h-full rounded-full"
                style={{ width: `${Math.min(100, (badge.value / badge.next) * 100)}%` }}
              />
            </span>
          </span>
          <ArrowRight size={17} className="text-volt shrink-0" aria-hidden />
        </Link>
      )}

      {week.length > 0 && (
        <section className="card mt-6 p-5" aria-labelledby="week" data-testid="today-week">
          <div className="flex items-center justify-between gap-3">
            <h2 id="week" className="text-[17px] font-semibold">
              {t('weekTitle')}
            </h2>
            {week.some((m) => m.now !== null) && (
              <ShareButton
                className="!px-3 !py-1.5 text-[13px]"
                title={t('weekShareTitle')}
                text={[
                  t('weekShareTitle'),
                  ...week
                    .filter((m) => m.now !== null)
                    .map((m) => {
                      const nf = new Intl.NumberFormat(locale === 'en' ? 'en' : 'cs-CZ', {
                        maximumFractionDigits: m.key === 'sleep' || m.key === 'water' ? 1 : 0,
                      })
                      return `${t(`week_${m.key}`)}: ${nf.format(m.now!)} ${t(`weekUnit_${m.key}`)}`
                    }),
                  t('weekShareFooter'),
                ].join('\n')}
              />
            )}
          </div>
          <p className="text-subtle mt-1 text-[13px]">{t('weekHint')}</p>
          <dl className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            {week.map((m) => {
              const nf = new Intl.NumberFormat(locale === 'en' ? 'en' : 'cs-CZ', {
                maximumFractionDigits: m.key === 'sleep' || m.key === 'water' ? 1 : 0,
              })
              const delta = m.now !== null && m.before !== null ? m.now - m.before : null
              return (
                <div key={m.key} data-testid={`week-${m.key}`}>
                  <dt className="text-subtle text-[13px]">{t(`week_${m.key}`)}</dt>
                  <dd className="stat-num mt-1 text-[21px]">
                    {m.now === null ? '—' : nf.format(m.now)}
                    <span className="text-subtle ml-1 text-[12.5px] font-normal tracking-normal">
                      {t(`weekUnit_${m.key}`)}
                    </span>
                  </dd>
                  <dd className="text-subtle text-[12.5px]">
                    {delta === null
                      ? t('weekNoCompare')
                      : t('weekDelta', {
                          d: `${delta > 0 ? '+' : delta < 0 ? '−' : '±'}${nf.format(Math.abs(delta))}`,
                        })}
                    {m.days < 3 && ` · ${t('weekFewDays', { n: m.days })}`}
                  </dd>
                </div>
              )
            })}
          </dl>
        </section>
      )}

      <section className="mt-8" aria-labelledby="reading" data-testid="today-reading">
        <h2 id="reading" className="text-[17px] font-medium">
          {t('readingTitle')}
        </h2>
        <p className="text-subtle mt-1 text-[13.5px]">{t('readingHint')}</p>
        <ul className="mt-3 grid gap-3 md:grid-cols-3">
          {reading.map((g) => (
            <li key={g.slug}>
              <Link
                href={`/jak-funguje-telo/${g.slug}`}
                className="card hover:border-volt/40 flex h-full flex-col gap-1.5 p-4 transition"
              >
                <span className="text-[15.5px] font-medium">{g.title}</span>
                <span className="text-muted line-clamp-2 text-[13.5px]">{g.hook}</span>
                <span className="text-subtle mt-auto font-mono text-[12px]">
                  {t('readingMinutes', { n: readingMinutes(g) })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-6">
        <CheckIn date={today} initial={checkIn} locked={loadFailed} />
      </div>
    </div>
  )
}
