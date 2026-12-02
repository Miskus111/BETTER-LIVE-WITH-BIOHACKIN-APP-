import Link from '@/components/ui/Link'
import { getTranslations } from 'next-intl/server'
import { Check, Dumbbell, Flame } from 'lucide-react'
import { cx } from '@/lib/format'
import { ringFraction, type Ring, type WeekDay } from '@/lib/today/rings'

const COLOR: Record<Ring['key'], string> = {
  train: 'var(--color-volt)',
  kcal: 'var(--color-ember)',
  protein: 'var(--color-cyan)',
  steps: 'var(--color-bio)',
  water: 'var(--color-aqua)',
}

/** Concentric progress rings, outermost first (drawn, not announced: the legend next to it carries the numbers). */
function RingsSvg({ rings }: { rings: Ring[] }) {
  const size = 168
  // five rings need thinner strokes so the innermost one still reads as a ring
  const stroke = rings.length > 4 ? 11 : 13
  const gap = rings.length > 4 ? 3 : 4
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="size-[150px] shrink-0 -rotate-90 sm:size-[168px]"
      aria-hidden
    >
      {rings.map((r, i) => {
        const radius = size / 2 - stroke / 2 - i * (stroke + gap)
        const c = 2 * Math.PI * radius
        const f = ringFraction(r)
        return (
          <g key={r.key}>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={COLOR[r.key]}
              strokeOpacity={0.16}
              strokeWidth={stroke}
            />
            {f > 0 && (
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={COLOR[r.key]}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={`${f * c} ${c}`}
              />
            )}
          </g>
        )
      })}
    </svg>
  )
}

/** Today's goals as rings with a legend: workouts this week, calories, protein, steps. */
export async function GoalRings({
  rings,
  locale = 'cs',
  fromHealth = false,
}: {
  rings: Ring[]
  locale?: 'cs' | 'en'
  /** show that today's steps / water were synced from Apple Health / Health Connect */
  fromHealth?: boolean
}) {
  const t = await getTranslations('today')
  const nf = new Intl.NumberFormat(locale === 'en' ? 'en' : 'cs-CZ', { maximumFractionDigits: 0 })
  return (
    <section
      className="card flex items-center gap-5 p-5 sm:gap-8"
      aria-labelledby="rings"
      data-testid="today-rings"
    >
      <RingsSvg rings={rings} />
      <div className="min-w-0 flex-1">
        <h2 id="rings" className="text-[15px] font-semibold">
          {t('ringsTitle')}
        </h2>
        {fromHealth && (
          <p
            className="bg-aqua/15 text-aqua mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[11.5px] font-bold"
            data-testid="rings-from-health"
          >
            {t('fromHealth')}
          </p>
        )}
        <ul className="mt-3 flex flex-col gap-2.5">
          {rings.map((r) => (
            <li key={r.key} className="flex items-start gap-2.5" data-testid={`ring-${r.key}`}>
              <span
                className="mt-1.5 size-2.5 shrink-0 rounded-full"
                style={{ background: COLOR[r.key] }}
                aria-hidden
              />
              <span className="min-w-0">
                <span className="text-subtle block text-[12.5px] leading-tight">{t(`ring_${r.key}`)}</span>
                <span className="stat-num block text-[19px]">
                  {nf.format(r.value)}
                  <span className="text-subtle ml-1 text-[12.5px] font-normal tracking-normal">
                    {r.target === null
                      ? t('ringNoTarget')
                      : `/ ${nf.format(r.target)} ${t(`ringUnit_${r.key}`)}`}
                  </span>
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** Monday–Sunday with the days trained, the current streak and the big "start workout" button. */
export async function TrainingWeek({
  days,
  streak,
  locale = 'cs',
}: {
  days: WeekDay[]
  streak: number
  locale?: 'cs' | 'en'
}) {
  const t = await getTranslations('today')
  const wd = new Intl.DateTimeFormat(locale === 'en' ? 'en' : 'cs-CZ', { weekday: 'short', timeZone: 'UTC' })
  const long = new Intl.DateTimeFormat(locale === 'en' ? 'en' : 'cs-CZ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
  return (
    <section className="card p-5" aria-labelledby="train-week" data-testid="today-train-week">
      <div className="flex items-center justify-between gap-3">
        <h2 id="train-week" className="text-[15px] font-semibold">
          {t('trainWeekTitle')}
        </h2>
        <span
          className={cx(
            'flex items-center gap-1 rounded-full px-2.5 py-1 text-[12.5px] font-semibold',
            streak > 0 ? 'bg-ember/15 text-ember' : 'text-subtle bg-white/[0.05]',
          )}
          data-testid="streak"
        >
          <Flame size={14} aria-hidden /> {streak > 0 ? t('streak', { n: streak }) : t('streakNone')}
        </span>
      </div>
      <ol className="mt-4 grid grid-cols-7 gap-1.5">
        {days.map((d) => {
          const date = new Date(`${d.day}T12:00:00Z`)
          return (
            <li key={d.day} className="flex flex-col items-center gap-1.5">
              <span
                className={cx('text-[11.5px] capitalize', d.today ? 'text-fg font-semibold' : 'text-subtle')}
              >
                {wd.format(date).replace('.', '')}
              </span>
              <span
                className={cx(
                  'flex size-9 items-center justify-center rounded-full text-[13px] font-semibold',
                  d.trained
                    ? 'bg-volt text-[#0c1400]'
                    : d.today
                      ? 'border-volt text-fg border-2'
                      : d.future
                        ? 'text-subtle border border-dashed border-white/15'
                        : 'text-subtle bg-white/[0.05]',
                )}
              >
                {d.trained ? <Check size={17} strokeWidth={3} aria-hidden /> : date.getUTCDate()}
                <span className="sr-only">
                  {long.format(date)}: {d.trained ? t('dayTrained') : t('dayRest')}
                </span>
              </span>
            </li>
          )
        })}
      </ol>
      <Link
        href="/train/session?new=1"
        className="btn btn-primary mt-5 w-full py-3 text-[15.5px]"
        data-testid="today-start-workout"
      >
        <Dumbbell size={18} strokeWidth={2.4} aria-hidden /> {t('startWorkout')}
      </Link>
    </section>
  )
}
