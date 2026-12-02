import Link from '@/components/ui/Link'
import { useLocale, useTranslations } from 'next-intl'
import { ArrowLeft, HeartPulse } from 'lucide-react'
import type { RecoveryKey, RecoveryMetric } from '@/lib/body/recovery'
import { cx } from '@/lib/format'

const COLOR: Record<RecoveryKey, string> = {
  sleep: '#a78bfa',
  steps: 'var(--color-bio)',
  resting_hr: 'var(--color-ember)',
  hrv: 'var(--color-volt)',
  water: 'var(--color-aqua)',
}
/** which direction of change is the good one */
const HIGHER_IS_BETTER: Record<RecoveryKey, boolean> = {
  sleep: true,
  steps: true,
  resting_hr: false,
  hrv: true,
  water: true,
}
const W = 300
const H = 64

function Bars({ values, color }: { values: (number | null)[]; color: string }) {
  const max = Math.max(0, ...values.filter((v): v is number => v !== null))
  const step = W / values.length
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 h-16 w-full" preserveAspectRatio="none" aria-hidden>
      {values.map((v, i) =>
        v === null || max === 0 ? (
          <rect
            key={i}
            x={i * step + 1}
            y={H - 2}
            width={step - 2}
            height={2}
            rx={1}
            fill="rgba(255,255,255,0.08)"
          />
        ) : (
          <rect
            key={i}
            x={i * step + 1}
            y={H - Math.max(3, (v / max) * H)}
            width={step - 2}
            height={Math.max(3, (v / max) * H)}
            rx={1.5}
            fill={color}
            fillOpacity={i >= values.length - 7 ? 1 : 0.45}
          />
        ),
      )}
    </svg>
  )
}

/** Sleep, steps, resting heart rate, HRV and water over 30 days: this week's average against last week's. */
export function RecoveryView({
  metrics,
  connected,
  readiness = null,
}: {
  metrics: RecoveryMetric[]
  connected: boolean
  /** today's readiness card, rendered by the page */
  readiness?: React.ReactNode
}) {
  const t = useTranslations('recovery')
  const locale = useLocale() === 'en' ? 'en' : 'cs-CZ'
  const fmt = (k: RecoveryKey, v: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: k === 'sleep' ? 1 : 0 }).format(v)
  const empty = metrics.every((m) => m.latest === null)

  return (
    <div className="space-y-6">
      <div>
        <Link href="/body" className="text-subtle hover:text-fg inline-flex items-center gap-1.5 text-[14px]">
          <ArrowLeft size={15} aria-hidden /> {t('back')}
        </Link>
        <h1 className="display mt-2 text-[34px] md:text-[44px]">{t('title')}</h1>
        <p className="text-muted mt-2 max-w-2xl text-[15px]">{t('intro')}</p>
      </div>

      {!connected && (
        <Link
          href="/settings#health"
          className="card hover:border-volt/40 flex items-center gap-3 p-4 transition"
          data-testid="recovery-connect"
        >
          <HeartPulse size={20} className="text-volt shrink-0" aria-hidden />
          <span className="flex-1">
            <span className="block text-[15px] font-semibold">{t('connect')}</span>
            <span className="text-subtle block text-[13px]">{t('connectHint')}</span>
          </span>
        </Link>
      )}

      {readiness}

      {empty ? (
        <p
          className="text-muted border-line rounded-2xl border border-dashed p-6 text-[14.5px]"
          data-testid="recovery-empty"
        >
          {t('empty')}
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2" data-testid="recovery-metrics">
          {metrics.map((m) => {
            const diff = m.avg7 !== null && m.avgPrev7 !== null ? m.avg7 - m.avgPrev7 : null
            const good = diff === null || diff === 0 ? null : diff > 0 === HIGHER_IS_BETTER[m.key]
            return (
              <li key={m.key} className="card p-4" data-testid={`recovery-${m.key}`}>
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[14px] font-semibold">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ background: COLOR[m.key] }}
                      aria-hidden
                    />
                    {t(`m_${m.key}`)}
                  </span>
                  <span className="text-subtle text-[12px]">{t('avg7')}</span>
                </div>
                <p className="mt-2 flex items-baseline gap-2">
                  <span className="stat-num text-[30px] leading-none">
                    {m.avg7 === null ? '—' : fmt(m.key, m.avg7)}
                  </span>
                  <span className="text-subtle text-[13px]">{t(`u_${m.key}`)}</span>
                  {diff !== null && Math.abs(diff) > 0 && (
                    <span
                      className={cx('ml-auto text-[12.5px] font-semibold', good ? 'text-bio' : 'text-warn')}
                      title={t('vsLastWeek')}
                    >
                      {diff > 0 ? '▲' : '▼'} {fmt(m.key, Math.abs(diff))}
                    </span>
                  )}
                </p>
                <Bars values={m.values} color={COLOR[m.key]} />
                <p className="text-subtle mt-1 text-[11.5px]">{t('days30')}</p>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
