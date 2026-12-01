'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { ScanBarcode, X } from 'lucide-react'
import { isBarcode, offToFood, offUrl, scannedEntry, type ScannedFood } from '@/lib/eat/barcode'
import { MAX_GRAMS, parseGrams } from '@/lib/eat/grams'
import { supabaseClient } from '@/lib/supabase/lazy'
import { useSafeTransition } from '@/lib/useSafeTransition'
import { cx } from '@/lib/format'
import { mealNow, type Meal } from '@/components/eat/FoodDiary'

type Db = { from: (t: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any
type Detector = { detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]> }
type DetectorCtor = new (o: { formats: string[] }) => Detector

const MEALS: Meal[] = ['breakfast', 'lunch', 'dinner', 'snack']

/**
 * Eat: scan a packaged food's barcode (camera where the browser can read barcodes, else type the number under
 * it), look it up in Open Food Facts and log the eaten grams to the diary.
 */
export function BarcodeScan({ day }: { day: string }) {
  const t = useTranslations('scan')
  const meals = useTranslations('eat')
  const locale = useLocale() === 'en' ? 'en' : 'cs'
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState('')
  const [food, setFood] = useState<ScannedFood | null>(null)
  const [grams, setGrams] = useState('')
  const [meal, setMeal] = useState<Meal>('snack')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [camera, setCamera] = useState<'off' | 'on' | 'unsupported'>('off')
  const [pending, start] = useSafeTransition(() => setMsg({ ok: false, text: t('error') }))
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)

  const stop = () => {
    stream.current?.getTracks().forEach((tr) => tr.stop())
    stream.current = null
    setCamera((c) => (c === 'on' ? 'off' : c))
  }
  useEffect(() => stop, [])

  const lookup = async (raw: string) => {
    const c = raw.replace(/\D/g, '')
    setMsg(null)
    setFood(null)
    if (!isBarcode(c)) return setMsg({ ok: false, text: t('invalid') })
    try {
      const res = await fetch(offUrl(c))
      const data = res.ok ? ((await res.json()) as { status?: number; product?: unknown }) : null
      const f = data?.status === 1 ? offToFood(c, data.product, locale) : null
      if (!f) return setMsg({ ok: false, text: t('notFound') })
      setFood(f)
      setGrams(String(f.servingG ?? 100))
      setMeal(mealNow(new Date()))
    } catch {
      setMsg({ ok: false, text: t('offline') })
    }
  }

  const startCamera = async () => {
    const Ctor = (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector
    if (!Ctor || !navigator.mediaDevices?.getUserMedia) return setCamera('unsupported')
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      stream.current = s
      setCamera('on')
      const v = video.current!
      v.srcObject = s
      await v.play()
      const detector = new Ctor({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] })
      const tick = async () => {
        if (!stream.current) return
        const found = await detector.detect(v).catch(() => [])
        const hit = found.map((b) => b.rawValue).find(isBarcode)
        if (hit) {
          stop()
          setCode(hit)
          void lookup(hit)
        } else setTimeout(tick, 250)
      }
      void tick()
    } catch {
      setCamera('unsupported')
      setMsg({ ok: false, text: t('cameraDenied') })
    }
  }

  const add = () => {
    if (!food) return
    const g = parseGrams(grams)
    if (!g) return setMsg({ ok: false, text: t('gramsInvalid', { max: MAX_GRAMS }) })
    start(async () => {
      const db = (await supabaseClient()) as unknown as Db
      const { error } = await db
        .from('food_logs')
        .insert({ client_id: crypto.randomUUID(), logged_on: day, meal, ...scannedEntry(food, g) })
      if (error) return setMsg({ ok: false, text: t('saveError') })
      setMsg({ ok: true, text: t('added', { name: food.name }) })
      setFood(null)
      setCode('')
      router.refresh()
    })
  }

  if (!open)
    return (
      <button
        type="button"
        className="btn btn-ghost mt-4 w-full !py-2.5"
        onClick={() => setOpen(true)}
        data-testid="scan-open"
      >
        <ScanBarcode size={17} aria-hidden /> {t('open')}
      </button>
    )

  return (
    <section className="card mt-4 p-5" aria-labelledby="scan-title" data-testid="scan">
      <div className="flex items-center justify-between gap-3">
        <h2 id="scan-title" className="flex items-center gap-2 text-[16px] font-semibold">
          <ScanBarcode size={18} className="text-volt" aria-hidden /> {t('title')}
        </h2>
        <button
          type="button"
          aria-label={t('close')}
          className="text-subtle hover:text-fg rounded-lg p-1.5"
          onClick={() => {
            stop()
            setOpen(false)
          }}
        >
          <X size={17} aria-hidden />
        </button>
      </div>

      <video
        ref={video}
        playsInline
        muted
        className={cx(
          'mt-3 aspect-[4/3] w-full rounded-2xl bg-black object-cover',
          camera !== 'on' && 'hidden',
        )}
      />
      {camera !== 'on' && (
        <button
          type="button"
          className="btn btn-primary mt-3 w-full !py-2.5"
          onClick={startCamera}
          disabled={camera === 'unsupported'}
          data-testid="scan-camera"
        >
          <ScanBarcode size={17} aria-hidden /> {t('camera')}
        </button>
      )}
      {camera === 'unsupported' && (
        <p className="text-subtle mt-2 text-[13px]" data-testid="scan-unsupported">
          {t('unsupported')}
        </p>
      )}

      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          start(() => lookup(code))
        }}
      >
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          inputMode="numeric"
          placeholder={t('codePlaceholder')}
          aria-label={t('codeLabel')}
          className="field !py-2"
          data-testid="scan-code"
        />
        <button className="btn btn-ghost shrink-0 !py-2" disabled={pending} data-testid="scan-lookup">
          {t('lookup')}
        </button>
      </form>

      {food && (
        <div className="border-line mt-4 rounded-2xl border p-4" data-testid="scan-food">
          <p className="text-[15px] font-semibold">{food.name}</p>
          {food.brand && <p className="text-subtle text-[13px]">{food.brand}</p>}
          <p className="text-muted mt-1 text-[13px]">
            {t('per100', { kcal: food.kcal, protein: food.protein, carbs: food.carbs, fat: food.fat })}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <label className="text-[13px]">
              {t('grams')}
              <input
                value={grams}
                onChange={(e) => setGrams(e.target.value)}
                inputMode="decimal"
                className="field mt-1 !py-1.5"
                data-testid="scan-grams"
              />
            </label>
            <label className="text-[13px]">
              {t('meal')}
              <select
                value={meal}
                onChange={(e) => setMeal(e.target.value as Meal)}
                className="field mt-1 !py-1.5"
              >
                {MEALS.map((m) => (
                  <option key={m} value={m}>
                    {meals(m)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button
            type="button"
            className="btn btn-primary mt-3 w-full !py-2"
            onClick={add}
            disabled={pending}
            data-testid="scan-add"
          >
            {t('add')}
          </button>
        </div>
      )}

      {msg && (
        <p
          role="status"
          className={cx('mt-3 text-[13.5px]', msg.ok ? 'text-bio' : 'text-[#ff9b9b]')}
          data-testid="scan-msg"
        >
          {msg.text}
        </p>
      )}
      <p className="text-subtle mt-3 text-[12px]">{t('source')}</p>
    </section>
  )
}
