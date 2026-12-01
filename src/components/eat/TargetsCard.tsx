import { getLocale, getTranslations } from 'next-intl/server'
import { HeartHandshake, ShieldCheck } from 'lucide-react'
import type { Targets } from '@/lib/eat/targets'
import { cx } from '@/lib/format'

type Totals = { kcal: number; protein: number; fat: number; carbs: number; fiber: number }

/** one colour per macro, the same as on Today (protein = cyan) */
const MACRO_BAR: Record<keyof Totals, string> = {
  kcal: 'bg-ember',
  protein: 'bg-cyan',
  carbs: 'bg-volt',
  fat: 'bg-ember',
  fiber: 'bg-bio',
}

export async function TargetsCard({
  result,
  totals,
  week = null,
}: {
  result:
    | { status: 'ok'; targets: Targets & { bmr: number; tdee: number } }
    | { status: 'incomplete' }
    | { status: 'support' }
  totals: Totals
  /** average of the past 7 logged days (today excluded) */
  week?: { days: number; kcal: number; protein: number } | null
}) {
  const t = await getTranslations('eat')
  // numbers in the app's language ("72.4" in English, "72,4" in Czech)
  const nl = (await getLocale()) === 'en' ? 'en' : 'cs-CZ'
  if (result.status === 'incomplete') return <p className="card text-muted p-5">{t('missingProfile')}</p>
  if (result.status === 'support')
    return (
      <section className="card flex gap-4 p-5" data-testid="eat-support">
        <HeartHandshake size={24} className="text-cyan shrink-0" aria-hidden />
        <div>
          <p className="font-medium">{t('supportTitle')}</p>
          <p className="text-muted mt-1 text-[14.5px]">{t('supportText')}</p>
          <p className="mt-2 text-[14px]">{t('supportLinks')}</p>
        </div>
      </section>
    )
  const tg = result.targets
  const rows: { key: keyof Totals; label: string; target: number; unit: string }[] = [
    { key: 'kcal', label: t('kcal'), target: tg.kcal, unit: '' },
    { key: 'protein', label: t('protein'), target: tg.proteinG, unit: 'g' },
    { key: 'carbs', label: t('carbs'), target: tg.carbsG, unit: 'g' },
    { key: 'fat', label: t('fat'), target: tg.fatG, unit: 'g' },
    { key: 'fiber', label: t('fiber'), target: tg.fiberG, unit: 'g' },
  ]
  const kcal = Math.round(totals.kcal)
  const left = tg.kcal - kcal
  const kcalPct = tg.kcal ? Math.min(1, Math.max(0, kcal / tg.kcal)) : 0
  const kcalOver = kcal > tg.kcal * 1.1
  const r = 62
  const c = 2 * Math.PI * r
  return (
    <section className="card p-5" data-testid="eat-targets">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="eyebrow">{t('targets')}</h2>
        <span className="text-subtle text-[12.5px]">
          {t('bmr')} {tg.bmr.toLocaleString(nl)} · {t('tdee')} {tg.tdee.toLocaleString(nl)} kcal
        </span>
      </div>
      <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-8">
        {/* calories left today, as a ring */}
        <div className="relative size-[150px] shrink-0" data-testid="eat-kcal-ring">
          <svg viewBox="0 0 150 150" className="size-full -rotate-90" aria-hidden>
            <circle
              cx="75"
              cy="75"
              r={r}
              fill="none"
              stroke="var(--color-ember)"
              strokeOpacity={0.16}
              strokeWidth={14}
            />
            {kcalPct > 0 && (
              <circle
                cx="75"
                cy="75"
                r={r}
                fill="none"
                stroke={kcalOver ? 'var(--color-warn)' : 'var(--color-ember)'}
                strokeWidth={14}
                strokeLinecap="round"
                strokeDasharray={`${kcalPct * c} ${c}`}
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="stat-num text-[30px]">{Math.abs(left).toLocaleString(nl)}</span>
            <span className="text-subtle text-[12px] leading-tight">
              {left >= 0 ? t('kcalLeft') : t('kcalOver')}
            </span>
          </div>
        </div>
        <ul className="grid w-full flex-1 gap-3">
          <li className="flex items-baseline justify-between text-[13.5px]">
            <span className="text-muted">{t('kcalEaten')}</span>
            <span className="stat-num text-[15px]">
              {kcal.toLocaleString(nl)}
              <span className="text-subtle font-normal tracking-normal">
                {' '}
                / {tg.kcal.toLocaleString(nl)} kcal
              </span>
            </span>
          </li>
          {rows.slice(1).map((row) => {
            const v = Math.round(totals[row.key])
            const pct = row.target ? Math.min(100, (v / row.target) * 100) : 0
            const over = v > row.target * 1.1 && row.key !== 'fiber' && row.key !== 'protein'
            return (
              <li key={row.key}>
                <div className="flex items-baseline justify-between">
                  <span className="text-muted text-[13.5px]">{row.label}</span>
                  <span className="stat-num text-[15px]">
                    {v.toLocaleString(nl)}
                    <span className="text-subtle font-normal tracking-normal">
                      {' '}
                      / {row.target.toLocaleString(nl)}
                      {row.unit && ` ${row.unit}`}
                    </span>
                  </span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-white/[0.06]">
                  <div
                    className={cx('h-full rounded-full', over ? 'bg-warn' : MACRO_BAR[row.key])}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      </div>
      {week && (
        <p className="text-muted mt-4 text-[13.5px]" data-testid="eat-week">
          {t('weekAverage', {
            days: week.days,
            kcal: week.kcal.toLocaleString(nl),
            kcalTarget: tg.kcal.toLocaleString(nl),
            protein: week.protein,
            proteinTarget: tg.proteinG,
          })}
        </p>
      )}
      {tg.limited && (
        <p className="text-subtle mt-3 flex gap-1.5 text-[12.5px]">
          <ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden /> {t('floorNote')}
        </p>
      )}
    </section>
  )
}
