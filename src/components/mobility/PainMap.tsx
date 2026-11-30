'use client'

import Link from '@/components/ui/Link'
import { useLocale, useTranslations } from 'next-intl'
import { cx } from '@/lib/format'
import { BODY_PATH } from './body-outline'
import type { Region } from '@/lib/pain/red-flags'

/** Tap points on the front silhouette (body coordinates 400 × 920). */
const POINTS: { region: Region; x: number; y: number }[] = [
  { region: 'neck', x: 200, y: 166 },
  { region: 'shoulder', x: 106, y: 212 },
  { region: 'upper_back', x: 200, y: 240 },
  { region: 'lower_back', x: 200, y: 392 },
  { region: 'hip', x: 148, y: 466 },
  { region: 'knee', x: 170, y: 668 },
  { region: 'ankle', x: 174, y: 878 },
  { region: 'wrist_elbow', x: 96, y: 366 },
]

export function PainMap({
  latest,
  trend = {},
}: {
  latest: Partial<Record<Region, number>>
  /** change of the 0–10 score over the reports (negative = better); shown from a 1-point change */
  trend?: Partial<Record<Region, number | null>>
}) {
  const t = useTranslations('mob')
  const locale = useLocale()
  const n1 = (n: number) => Math.abs(n).toLocaleString(locale === 'en' ? 'en' : 'cs-CZ')
  return (
    <div className="grid items-center gap-6 md:grid-cols-[280px_1fr]">
      <svg viewBox="0 0 400 920" className="mx-auto h-[460px] w-auto" role="group" aria-label={t('pain')}>
        <path d={BODY_PATH} fill="rgba(94,231,255,0.06)" stroke="rgba(143,233,255,0.45)" strokeWidth={1.5} />
        {POINTS.map((p) => {
          const score = latest[p.region]
          const hot = score !== undefined && score >= 5
          return (
            <Link
              key={p.region}
              href={`/mobility/pain/${p.region}`}
              aria-label={
                score === undefined
                  ? t(`regions.${p.region}`)
                  : t('regionScore', { region: t(`regions.${p.region}`), score })
              }
              data-testid={`pain-${p.region}`}
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={26}
                fill={hot ? 'rgba(255,125,139,0.25)' : 'rgba(94,231,255,0.12)'}
                className="transition hover:opacity-80"
              />
              <circle cx={p.x} cy={p.y} r={8} fill={hot ? '#ff7d8b' : '#5ee7ff'} />
              {score !== undefined && (
                <text
                  x={p.x + 30}
                  y={p.y + 6}
                  fontSize={22}
                  fill="#eef3f7"
                  fontFamily="var(--font-geist-mono)"
                >
                  {score}
                </text>
              )}
            </Link>
          )
        })}
      </svg>
      <div>
        <p className="text-muted text-[15px]">{t('painIntro')}</p>
        <ul className="mt-4 grid grid-cols-2 gap-2">
          {POINTS.map((p) => (
            <li key={p.region}>
              <Link
                href={`/mobility/pain/${p.region}`}
                className="card hover:border-cyan/40 flex items-center justify-between p-3 text-[14.5px]"
              >
                {t(`regions.${p.region}`)}
                <span className="flex items-center gap-2">
                  {(() => {
                    const d = trend[p.region]
                    if (d == null || Math.abs(d) < 1) return null
                    return (
                      <span
                        className={cx('font-mono text-[12.5px]', d < 0 ? 'text-bio' : 'text-warn')}
                        data-testid={`trend-${p.region}`}
                      >
                        <span aria-hidden>
                          {d < 0 ? '↓' : '↑'} {n1(d)}
                        </span>
                        <span className="sr-only">
                          {t(d < 0 ? 'trendBetter' : 'trendWorse', { n: Math.abs(d) })}
                        </span>
                      </span>
                    )
                  })()}
                  {latest[p.region] !== undefined && (
                    <span className="text-subtle font-mono text-[13px]">{latest[p.region]}/10</span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
