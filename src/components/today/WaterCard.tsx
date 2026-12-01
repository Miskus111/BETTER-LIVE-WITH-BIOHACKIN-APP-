'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { Droplet, Minus, Plus } from 'lucide-react'
import { addWater } from '@/app/(app)/today/actions'
import { addWaterMl, WATER_STEPS } from '@/lib/today/water'
import { useSafeTransition } from '@/lib/useSafeTransition'

/** Today's water with one-tap glasses; the total shows at once and goes back if saving fails. */
export function WaterCard({ initialMl, goalMl }: { initialMl: number | null; goalMl: number }) {
  const t = useTranslations('today')
  const locale = useLocale() === 'en' ? 'en' : 'cs-CZ'
  const router = useRouter()
  const [ml, setMl] = useState(initialMl ?? 0)
  const [error, setError] = useState(false)
  const [pending, start] = useSafeTransition(() => setError(true))
  const l = (v: number) =>
    new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 2 }).format(v / 1000)
  const share = goalMl > 0 ? Math.min(1, ml / goalMl) : 0

  const add = (delta: number) => {
    const before = ml
    setMl(addWaterMl(before, delta))
    setError(false)
    start(async () => {
      const r = await addWater(delta)
      if (r.ok && r.waterMl !== undefined) {
        setMl(r.waterMl)
        router.refresh()
      } else {
        setMl(before)
        setError(true)
      }
    })
  }

  return (
    <section
      id="water"
      className="card scroll-mt-20 p-5"
      aria-labelledby="water-title"
      data-testid="water-card"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="water-title" className="eyebrow !text-aqua flex items-center gap-1.5">
          <Droplet size={14} aria-hidden /> {t('waterTitle')}
        </h2>
        <span className="text-subtle text-[12.5px]">{t('waterGoal', { goal: l(goalMl) })}</span>
      </div>
      <p className="mt-3 flex items-baseline gap-1.5" aria-live="polite">
        <span className="stat-num text-[40px] leading-none" data-testid="water-total">
          {l(ml)}
        </span>
        <span className="text-subtle text-[16px] font-semibold">l</span>
        {ml >= goalMl && <span className="text-volt ml-2 text-[13.5px] font-semibold">{t('waterDone')}</span>}
      </p>
      <div
        className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/[0.07]"
        role="progressbar"
        aria-label={t('waterTitle')}
        aria-valuemin={0}
        aria-valuemax={goalMl}
        aria-valuenow={ml}
      >
        <div
          className="bg-aqua h-full rounded-full transition-[width]"
          style={{ width: `${share * 100}%` }}
        />
      </div>
      <div className="mt-4 flex gap-2">
        {WATER_STEPS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => add(d)}
            className="btn btn-ghost flex-1 !py-2"
            data-testid={`water-add-${d}`}
          >
            <Plus size={15} aria-hidden /> {d} ml
          </button>
        ))}
        <button
          type="button"
          onClick={() => add(-WATER_STEPS[0])}
          disabled={ml <= 0 || pending}
          aria-label={t('waterUndo', { ml: WATER_STEPS[0] })}
          className="btn btn-ghost !px-3 !py-2"
          data-testid="water-undo"
        >
          <Minus size={15} aria-hidden />
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[13.5px] text-[#ff9b9b]" data-testid="water-error">
          {t('waterError')}
        </p>
      )}
    </section>
  )
}
