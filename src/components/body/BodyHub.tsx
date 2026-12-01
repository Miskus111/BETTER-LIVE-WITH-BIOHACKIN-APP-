import Link from '@/components/ui/Link'
import { useLocale, useTranslations } from 'next-intl'
import { ArrowRight, Camera, ExternalLink, FileText, HeartPulse, Plus, Scale } from 'lucide-react'
import { sparkPoints, type BodySummary } from '@/lib/body/summary'
import { webUrl } from '@/lib/web'

const W = 160
const H = 48

/**
 * Body tab: the current trend weight with a 30-day sparkline, the photo journal at a glance, and links on.
 * Changes are shown without a good/bad colour: the goal (and any eating-risk signal) is judged on the weight page.
 */
export function BodyHub({ summary: s }: { summary: BodySummary }) {
  const t = useTranslations('bodyHub')
  const nav = useTranslations('nav')
  const rep = useTranslations('report')
  const locale = useLocale() === 'en' ? 'en' : 'cs'
  const nf = new Intl.NumberFormat(locale === 'en' ? 'en' : 'cs-CZ', { maximumFractionDigits: 1 })
  const df = (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale === 'en' ? 'en-GB' : 'cs-CZ', {
      day: 'numeric',
      month: 'numeric',
    })
  const signed = (v: number | null) =>
    v === null ? '—' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${nf.format(Math.abs(v))} kg`

  return (
    <div className="space-y-3">
      <h1 className="display text-[34px] md:text-[44px]">{nav('body')}</h1>
      <div className="grid gap-3 md:grid-cols-2">
        <Link
          href="/body/weight"
          className="card hover:border-volt/40 block p-5 transition"
          data-testid="weight-link"
        >
          <span className="flex items-center justify-between">
            <span className="eyebrow flex items-center gap-1.5">
              <Scale size={14} aria-hidden /> {t('weightTitle')}
            </span>
            <ArrowRight size={17} className="text-volt" aria-hidden />
          </span>
          {s.current !== null ? (
            <>
              <span className="mt-3 flex items-end justify-between gap-4">
                <span className="stat-num text-[44px] leading-none" data-testid="body-weight">
                  {nf.format(s.current)}
                  <span className="text-subtle ml-1 text-[18px] font-semibold">kg</span>
                </span>
                {s.spark.length > 0 && (
                  <svg
                    viewBox={`0 0 ${W} ${H}`}
                    width={W}
                    height={H}
                    className="max-w-[45%] shrink"
                    aria-hidden
                    data-testid="body-spark"
                  >
                    <polyline
                      points={sparkPoints(s.spark, W, H)}
                      fill="none"
                      stroke="var(--color-volt)"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </span>
              <span className="mt-4 grid grid-cols-3 gap-2 text-[12.5px]">
                <span>
                  <span className="text-subtle block">{t('change30')}</span>
                  <span className="stat-num block text-[16px]">{signed(s.change30)}</span>
                </span>
                <span>
                  <span className="text-subtle block">{t('perWeek')}</span>
                  <span className="stat-num block text-[16px]">{signed(s.perWeek)}</span>
                </span>
                <span>
                  <span className="text-subtle block">{t('lastWeighIn')}</span>
                  <span className="stat-num block text-[16px]">{s.lastDate ? df(s.lastDate) : '—'}</span>
                </span>
              </span>
            </>
          ) : (
            <span className="mt-3 block">
              <span className="text-muted block text-[15px]">{t('noWeight')}</span>
              <span className="text-volt mt-2 inline-flex items-center gap-1 text-[14px] font-semibold">
                <Plus size={15} aria-hidden /> {t('logWeight')}
              </span>
            </span>
          )}
        </Link>

        <Link
          href="/body/photos"
          className="card hover:border-volt/40 block p-5 transition"
          data-testid="photos-link"
        >
          <span className="flex items-center justify-between">
            <span className="eyebrow flex items-center gap-1.5">
              <Camera size={14} aria-hidden /> {t('photosTitle')}
            </span>
            <ArrowRight size={17} className="text-volt" aria-hidden />
          </span>
          {s.photos > 0 ? (
            <>
              <span className="stat-num mt-3 block text-[44px] leading-none" data-testid="body-photos">
                {s.photos}
              </span>
              <span className="text-subtle mt-2 block text-[13px]">
                {t('photoCount', { count: s.photos })}
                {s.lastPhoto && ` · ${t('lastPhoto', { date: df(s.lastPhoto) })}`}
              </span>
            </>
          ) : (
            <span className="mt-3 block">
              <span className="text-muted block text-[15px]">{t('noPhotos')}</span>
              <span className="text-volt mt-2 inline-flex items-center gap-1 text-[14px] font-semibold">
                <Plus size={15} aria-hidden /> {t('addPhoto')}
              </span>
            </span>
          )}
        </Link>
      </div>

      <h2 className="eyebrow pt-4">{t('more')}</h2>
      <Link
        href="/body/recovery"
        className="card hover:border-volt/40 flex items-center gap-3 p-4 transition"
        data-testid="recovery-link"
      >
        <HeartPulse size={20} className="text-volt shrink-0" aria-hidden />
        <span className="flex-1">
          <span className="block text-[15px] font-medium">{t('recoveryTitle')}</span>
          <span className="text-subtle block text-[13px]">{t('recoveryHint')}</span>
        </span>
        <ArrowRight size={17} className="text-volt" aria-hidden />
      </Link>
      <Link
        href="/body/report"
        className="card hover:border-volt/40 flex items-center gap-3 p-4 transition"
        data-testid="report-link"
      >
        <FileText size={20} className="text-volt shrink-0" aria-hidden />
        <span className="flex-1">
          <span className="block text-[15px] font-medium">{rep('linkTitle')}</span>
          <span className="text-subtle block text-[13px]">{rep('linkHint')}</span>
        </span>
        <ArrowRight size={17} className="text-volt" aria-hidden />
      </Link>
      <a
        href={webUrl('/')}
        className="card hover:border-volt/40 flex items-center gap-3 p-4 transition"
        data-testid="body-map-link"
      >
        <ExternalLink size={20} className="text-volt shrink-0" aria-hidden />
        <span className="flex-1">
          <span className="block text-[15px] font-medium">{nav('bodyMap')}</span>
          <span className="text-subtle block text-[13px]">{nav('bodyMapHint')}</span>
        </span>
        <ArrowRight size={17} className="text-volt" aria-hidden />
      </a>
    </div>
  )
}
