import Link from '@/components/ui/Link'
import { useLocale, useTranslations } from 'next-intl'
import { ArrowLeft } from 'lucide-react'
import type { HealthReport } from '@/lib/report'
import { MARKER_BY_KEY } from '@/lib/labs/markers'
import { SUPPLEMENT_BY_ID } from '@/data/supplement-library'
import { PrintButton } from '@/components/ui/PrintButton'
import { ShareButton } from '@/components/ui/ShareButton'

/** A one-page 30-day summary to print, save as PDF or share with a doctor or coach. */
export function ReportView({ report: r, name }: { report: HealthReport; name: string }) {
  const t = useTranslations('report')
  const rt = useTranslations('recovery')
  const locale = useLocale() === 'en' ? 'en' : 'cs'
  const nl = locale === 'en' ? 'en' : 'cs-CZ'
  const nf = (v: number, d = 1) => new Intl.NumberFormat(nl, { maximumFractionDigits: d }).format(v)
  const date = (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale === 'en' ? 'en-GB' : 'cs-CZ', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    })
  const signed = (v: number | null) =>
    v === null ? '—' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${nf(Math.abs(v))} kg`
  const suppName = (id: string) =>
    (SUPPLEMENT_BY_ID as Record<string, { name: Record<'cs' | 'en', string> } | undefined>)[id]?.name[
      locale
    ] ?? id
  const rec = r.recovery.filter((m) => m.avg7 !== null || m.latest !== null)
  const avg30 = (vals: (number | null)[]) => {
    const v = vals.filter((x): x is number => x !== null)
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
  }

  const lines = [
    `${t('title')} — ${name} (${date(r.from)} – ${date(r.to)})`,
    `${t('weight')}: ${r.weight.current === null ? '—' : `${nf(r.weight.current)} kg`}, ${t('change30')} ${signed(r.weight.change30)}`,
    `${t('training')}: ${t('trainingLine', { workouts: r.training.workouts, sports: r.training.sports, minutes: r.training.minutes })}`,
    ...rec.map((m) => {
      const a = avg30(m.values)
      return `${rt(`m_${m.key}`)}: ${a === null ? '—' : `${nf(a, m.key === 'sleep' ? 1 : 0)} ${rt(`u_${m.key}`)}`}`
    }),
    ...(r.labs.length
      ? [
          `${t('labs')}: ${r.labs
            .map(
              (l) =>
                `${MARKER_BY_KEY[l.marker]?.[locale] ?? l.marker} ${nf(l.value, 2)} ${l.unit} (${t(`flag_${l.flag}`)})`,
            )
            .join(', ')}`,
        ]
      : []),
    ...(r.supplements.length
      ? [`${t('supplements')}: ${r.supplements.map((s) => suppName(s)).join(', ')}`]
      : []),
  ]

  return (
    <article className="report mx-auto max-w-2xl space-y-5" data-testid="report">
      <div data-print-hide>
        <Link href="/body" className="text-subtle hover:text-fg inline-flex items-center gap-1.5 text-[14px]">
          <ArrowLeft size={15} aria-hidden /> {t('back')}
        </Link>
      </div>
      <header>
        <h1 className="display text-[30px] md:text-[38px]">{t('title')}</h1>
        <p className="text-muted mt-1 text-[14.5px]">
          {name} · {date(r.from)} – {date(r.to)}
        </p>
        <div className="mt-4 flex flex-wrap gap-2" data-print-hide>
          <PrintButton label={t('print')} />
          <ShareButton title={t('title')} text={lines.join('\n')} />
        </div>
      </header>

      <section className="card p-5" data-testid="report-weight">
        <h2 className="eyebrow mb-2">{t('weight')}</h2>
        <dl className="grid grid-cols-3 gap-3 text-[14px]">
          <div>
            <dt className="text-subtle text-[12.5px]">{t('current')}</dt>
            <dd className="stat-num text-[20px]">
              {r.weight.current === null ? '—' : `${nf(r.weight.current)} kg`}
            </dd>
          </div>
          <div>
            <dt className="text-subtle text-[12.5px]">{t('change30Label')}</dt>
            <dd className="stat-num text-[20px]">{signed(r.weight.change30)}</dd>
          </div>
          <div>
            <dt className="text-subtle text-[12.5px]">{t('weighIns')}</dt>
            <dd className="stat-num text-[20px]">{r.weight.weighIns}</dd>
          </div>
        </dl>
      </section>

      <section className="card p-5" data-testid="report-training">
        <h2 className="eyebrow mb-2">{t('training')}</h2>
        <p className="text-[15px]">
          {t('trainingLine', {
            workouts: r.training.workouts,
            sports: r.training.sports,
            minutes: r.training.minutes,
          })}
        </p>
      </section>

      <section className="card p-5" data-testid="report-recovery">
        <h2 className="eyebrow mb-2">{t('recovery')}</h2>
        {rec.length === 0 ? (
          <p className="text-muted text-[14px]">{t('none')}</p>
        ) : (
          <table className="w-full text-left text-[14px]">
            <thead className="text-subtle text-[12.5px]">
              <tr>
                <th className="py-1 font-normal">&nbsp;</th>
                <th className="py-1 font-normal">{t('avg30')}</th>
                <th className="py-1 font-normal">{t('avg7')}</th>
              </tr>
            </thead>
            <tbody>
              {rec.map((m) => {
                const a = avg30(m.values)
                const d = m.key === 'sleep' ? 1 : 0
                return (
                  <tr key={m.key} className="border-line border-t">
                    <td className="py-1.5">{rt(`m_${m.key}`)}</td>
                    <td className="stat-num py-1.5">
                      {a === null ? '—' : `${nf(a, d)} ${rt(`u_${m.key}`)}`}
                    </td>
                    <td className="stat-num py-1.5">
                      {m.avg7 === null ? '—' : `${nf(m.avg7, d)} ${rt(`u_${m.key}`)}`}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>

      <section className="card p-5" data-testid="report-labs">
        <h2 className="eyebrow mb-2">{t('labs')}</h2>
        {r.labs.length === 0 ? (
          <p className="text-muted text-[14px]">{t('labsNone')}</p>
        ) : (
          <ul className="space-y-1 text-[14px]">
            {r.labs.map((l) => (
              <li key={l.marker} className="flex flex-wrap justify-between gap-x-3">
                <span>{MARKER_BY_KEY[l.marker]?.[locale] ?? l.marker}</span>
                <span className="stat-num">
                  {nf(l.value, 2)} {l.unit} · {t(`flag_${l.flag}`)}
                  {l.takenOn && <span className="text-subtle"> · {date(l.takenOn)}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-5" data-testid="report-supplements">
        <h2 className="eyebrow mb-2">{t('supplements')}</h2>
        <p className="text-[14px]">
          {r.supplements.length ? r.supplements.map((s) => suppName(s)).join(', ') : t('none')}
        </p>
      </section>

      <p className="text-subtle text-[12.5px]">{t('note')}</p>
    </article>
  )
}
