import Link from '@/components/ui/Link'
import { getTranslations } from 'next-intl/server'
import { Gauge } from 'lucide-react'
import type { Readiness } from '@/lib/today/readiness'
import { cx } from '@/lib/format'

const TONE = { high: 'text-volt', medium: 'text-warn', low: 'text-[#ff9b9b]' } as const
const BAR = { high: 'bg-volt', medium: 'bg-warn', low: 'bg-[#ff9b9b]' } as const

/** Today's readiness from sleep, resting heart rate and HRV against the person's own 14-day average. */
export async function ReadinessCard({
  r,
  locale = 'cs',
  link = true,
}: {
  r: Readiness
  locale?: 'cs' | 'en'
  /** the link to Recovery (off on the Recovery screen itself) */
  link?: boolean
}) {
  const t = await getTranslations('readiness')
  const nf = new Intl.NumberFormat(locale === 'en' ? 'en' : 'cs-CZ', { maximumFractionDigits: 1 })
  return (
    <section className="card mt-3 p-5" aria-labelledby="readiness-title" data-testid="readiness">
      <div className="flex items-center justify-between gap-3">
        <h2 id="readiness-title" className="eyebrow flex items-center gap-1.5">
          <Gauge size={14} aria-hidden /> {t('title')}
        </h2>
        {link && (
          <Link href="/body/recovery" className="link text-[13px]">
            {t('more')}
          </Link>
        )}
      </div>
      <div className="mt-3 flex items-center gap-4">
        <p className={cx('stat-num text-[44px] leading-none', TONE[r.level])} data-testid="readiness-score">
          {r.score}
        </p>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold">{t(`level_${r.level}`)}</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.07]" aria-hidden>
            <div className={cx('h-full rounded-full', BAR[r.level])} style={{ width: `${r.score}%` }} />
          </div>
        </div>
      </div>
      <ul className="mt-3 space-y-1 text-[13.5px]" data-testid="readiness-factors">
        {r.factors.map((f) => (
          <li key={f.key} className="flex justify-between gap-3">
            <span className="text-muted">
              {t(`f_${f.key}`, {
                today: nf.format(f.today),
                base: f.baseline === null ? '—' : nf.format(f.baseline),
              })}
            </span>
            <span
              className={cx(
                'stat-num shrink-0',
                f.points > 0 ? 'text-bio' : f.points < 0 ? 'text-warn' : 'text-subtle',
              )}
            >
              {f.points > 0 ? '+' : f.points < 0 ? '−' : '±'}
              {Math.abs(f.points)}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-subtle mt-3 text-[12px]">{t('note')}</p>
    </section>
  )
}
