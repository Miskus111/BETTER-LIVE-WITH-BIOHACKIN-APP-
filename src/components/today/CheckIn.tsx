'use client'

import { useSafeTransition } from '@/lib/useSafeTransition'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { saveCheckIn, type CheckInInput } from '@/app/(app)/today/actions'
import { CHECKIN_LIMITS, parseCheckInField } from '@/lib/today/checkin'

export function CheckIn({
  date,
  initial,
  locked = false,
}: {
  date: string
  initial: Partial<CheckInInput>
  /** the saved values didn't load: an empty field clears a value, so saving now could wipe the day's data */
  locked?: boolean
}) {
  const t = useTranslations('today')
  const router = useRouter()
  const [msg, setMsg] = useState<string | null>(null)
  const [bad, setBad] = useState<string[]>([])
  const [pending, start] = useSafeTransition(() => setMsg(t('checkinError')))
  const fields = [
    ['sleep_hours', 'h', 'decimal'],
    ['sleep_quality', '1–5', 'numeric'],
    ['steps', '', 'numeric'],
    ['water_ml', 'ml', 'numeric'],
    ['hrv_ms', 'ms', 'numeric'],
    ['resting_hr', 'bpm', 'numeric'],
    ['stress', '1–5', 'numeric'],
  ] as const
  return (
    <form
      className="card p-5"
      aria-labelledby="checkin"
      data-testid="checkin"
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        const values = fields.map(([k]) => [k, parseCheckInField(k, String(f.get(k) ?? ''))] as const)
        const invalid = values.filter(([, v]) => v === undefined).map(([k]) => k)
        setBad(invalid)
        if (invalid.length) {
          const l = CHECKIN_LIMITS[invalid[0]]
          setMsg(t('checkinInvalid', { field: t(`f_${invalid[0]}`), min: l.min, max: l.max }))
          e.currentTarget.querySelector<HTMLInputElement>(`[name="${invalid[0]}"]`)?.focus()
          return
        }
        const input = { date, ...Object.fromEntries(values) } as CheckInInput
        start(async () => {
          const r = await saveCheckIn(input)
          setMsg(r.ok ? t('checkinSaved') : t('checkinError'))
          if (r.ok) router.refresh()
        })
      }}
    >
      <h2 id="checkin" className="text-[17px] font-medium">
        {t('checkin')}
      </h2>
      <p className="text-muted mt-1 text-[14px]">{t('checkinHint')}</p>
      {locked && (
        <p className="mt-2 text-[13.5px] text-[#ff9b9b]" data-testid="checkin-locked">
          {t('checkinLocked')}
        </p>
      )}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {fields.map(([k, unit, mode]) => (
          <label key={k} className="text-[13.5px]">
            {t(`f_${k}`)} {unit && <span className="text-subtle">({unit})</span>}
            <input
              name={k}
              inputMode={mode}
              defaultValue={initial[k] ?? ''}
              aria-invalid={bad.includes(k) || undefined}
              className="field mt-1 !py-1.5"
            />
          </label>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button className="btn btn-primary !py-2" disabled={pending || locked}>
          {t('checkinSave')}
        </button>
        {msg && (
          <span className="text-muted text-[14px]" role="status">
            {msg}
          </span>
        )}
      </div>
    </form>
  )
}
