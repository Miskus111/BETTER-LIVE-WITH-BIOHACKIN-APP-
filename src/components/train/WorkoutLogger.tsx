'use client'

import Link from '@/components/ui/Link'
import { useRouter } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Calculator, Check, CloudOff, Link2, Plus, Trash2, Trophy, WifiOff } from 'lucide-react'
import { useSession, type SessionExercise, type SessionSet } from '@/lib/train/session-store'
import { estimate1RM, toLb, volume, type SetType } from '@/lib/train/strength'
import { recordSetIds, recordsBySlug, withQueued } from '@/lib/train/live-records'
import type { PRs } from '@/lib/train/strength'
import { supabaseClient } from '@/lib/supabase/lazy'
import { isSupabaseConfigured } from '@/lib/supabase/env'
import { useHydrated } from '@/lib/useHydrated'
import { cx } from '@/lib/format'
import { ExercisePicker } from './ExercisePicker'
import { SetNumberInput } from './SetNumberInput'
import { parseReps, parseRpe, parseWeight } from '@/lib/train/set-input'
import { PlateCalculator } from './PlateCalculator'
import { RestTimer } from './RestTimer'
import { useExerciseName } from './useExerciseName'

const TYPES: SetType[] = ['normal', 'warmup', 'drop', 'failure']
const TYPE_MARK: Record<SetType, string> = { normal: '', warmup: 'W', drop: 'D', failure: 'F' }

function useElapsed(since: string | undefined) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  if (!since) return '0:00'
  const s = Math.max(0, Math.floor((now - new Date(since).getTime()) / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return h
    ? `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
    : `${m}:${String(s % 60).padStart(2, '0')}`
}

export function WorkoutLogger({ home = '/train' }: { home?: string }) {
  const t = useTranslations('train')
  const locale = useLocale()
  const hydrated = useHydrated()
  const router = useRouter()
  const s = useSession()
  const name = useExerciseName()
  const [picker, setPicker] = useState(false)
  const [plates, setPlates] = useState<number | null>(null)
  const [savedOffline, setSavedOffline] = useState(false)
  const elapsed = useElapsed(s.active?.startedAt)
  const online = typeof navigator === 'undefined' ? true : navigator.onLine
  // all-time bests, so a set that beats one can be celebrated right away; offline there are none and nothing shows
  const [records, setRecords] = useState<Record<string, PRs>>({})
  useEffect(() => {
    if (!isSupabaseConfigured() || !navigator.onLine) return
    let live = true
    type Db = {
      from: (t: string) => { select: (c: string) => PromiseLike<{ data: unknown; error: unknown }> }
    }
    void (async () => {
      const db = (await supabaseClient()) as unknown as Db
      const { data, error } = await db.from('personal_records').select('kind, value, exercises(slug)')
      if (live && !error && Array.isArray(data)) setRecords(recordsBySlug(data))
    })()
    return () => {
      live = false
    }
  }, [])

  // workouts not synced yet count too: a queued 105 kg makes today's 102.5 kg no record
  const known = useMemo(() => withQueued(records, s.queue), [records, s.queue])
  const recordFlags = useMemo(
    () =>
      Object.fromEntries(
        (s.active?.exercises ?? []).map((e) => [e.id, recordSetIds(known[e.slug], e.slug, e.sets)]),
      ),
    [s.active?.exercises, known],
  )
  const finishing = useRef(false)
  const stats = useMemo(() => {
    const all = (s.active?.exercises ?? []).flatMap((e) =>
      e.sets.map((x) => ({
        exercise: e.slug,
        weightKg: x.weightKg ?? 0,
        reps: x.reps ?? 0,
        type: x.type,
        completed: x.done,
      })),
    )
    return { volume: volume(all), done: all.filter((x) => x.completed).length }
  }, [s.active])

  useEffect(() => {
    if (!hydrated || savedOffline) return
    // "Start workout" links from Today, the + menu and the sidebar open ?new=1: start an empty workout here, or
    // resume the one already running. The flag is always dropped from the address: left there, Finish (which
    // clears the active workout before navigating away) would start a new empty one, and so would reload or Back.
    if (new URLSearchParams(window.location.search).get('new') === '1') {
      window.history.replaceState(null, '', window.location.pathname)
      if (!s.active) s.start()
      return
    }
    // Finish clears the active workout and then navigates to ?finished=1 itself; bouncing here would race it
    if (!s.active && !finishing.current) router.replace(home)
  }, [hydrated, s, router, home, savedOffline])

  if (savedOffline) {
    const pending = s.queue.filter((w) => !w.synced).length
    return (
      <div className="card mx-auto mt-10 max-w-md p-6 text-center" role="status" data-testid="saved-offline">
        <CloudOff size={28} className="text-warn mx-auto" aria-hidden />
        <p className="mt-3 text-[16px]">{t('savedOffline')}</p>
        <p className="text-muted mt-1 font-mono text-[13px]">
          {t('pending')}: {pending}
        </p>
        <Link href={home} className="btn btn-ghost mt-5">
          {t('backToTrain')}
        </Link>
      </div>
    )
  }

  if (!hydrated || !s.active) return <div className="h-64" aria-busy="true" />
  const a = s.active
  const lb = s.units === 'lb'
  // decimals the way the user types them: "102,5" in Czech, "102.5" in English (the parsers accept both)
  const dec = (n: number) => (locale === 'en' ? String(n) : String(n).replace('.', ','))
  const show = (kg: number | null) => (kg === null ? '' : dec(lb ? toLb(kg) : kg))

  const complete = (e: SessionExercise, x: SessionSet) => {
    const done = !x.done
    s.updateSet(e.id, x.id, { done })
    if (done) {
      // ask once for notification permission so the rest timer can alert in the background
      if ('Notification' in window && Notification.permission === 'default')
        void Notification.requestPermission()
      s.startRest()
    }
  }

  const finish = async () => {
    finishing.current = true
    const q = s.finish()
    if (!q) {
      finishing.current = false
      return
    }
    if (!navigator.onLine) {
      // a route change needs the server; stay here until the connection is back
      setSavedOffline(true)
      return
    }
    // the Train page uploads the queue as it opens (and retries when back online); waiting for the upload here
    // left the person on a blank page while a slow connection retried
    router.replace(`${home}?finished=1`)
  }

  return (
    <div className="pb-24">
      <div className="flex flex-wrap items-center gap-3">
        <input
          aria-label={t('workoutName')}
          value={a.name}
          placeholder={t('defaultName')}
          onChange={(e) => s.rename(e.target.value)}
          className="display focus:border-volt min-w-0 flex-1 border-b border-transparent bg-transparent text-[34px] outline-none placeholder:text-white/40"
        />
        <button type="button" onClick={finish} className="btn btn-primary" data-testid="finish-workout">
          <Check size={16} aria-hidden /> {t('finish')}
        </button>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2" data-testid="session-stats">
        {(
          [
            [t('elapsed'), elapsed, ''],
            [t('volume'), dec(lb ? toLb(stats.volume) : stats.volume), s.units],
            [t('setsDone'), String(stats.done), ''],
          ] as const
        ).map(([label, value, unit]) => (
          <div key={label} className="card px-3 py-2.5">
            <dt className="text-subtle truncate text-[12px]">{label}</dt>
            <dd className="stat-num mt-1 truncate text-[20px]">
              {value}
              {unit && (
                <span className="text-subtle ml-1 text-[12px] font-normal tracking-normal">{unit}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-2 flex justify-end">
        <div className="border-line inline-flex rounded-full border p-0.5 text-[13px]">
          {(['kg', 'lb'] as const).map((u) => (
            <button
              key={u}
              type="button"
              aria-pressed={s.units === u}
              onClick={() => s.setUnits(u)}
              className={cx(
                'rounded-full px-2.5 py-0.5',
                s.units === u ? 'bg-volt font-semibold text-[#0c1400]' : '',
              )}
            >
              {u}
            </button>
          ))}
        </div>
      </div>
      {!online && (
        <p className="border-warn/30 bg-warn/[0.06] mt-4 flex gap-2 rounded-xl border p-3 text-[14px]">
          <WifiOff size={16} className="text-warn mt-0.5 shrink-0" aria-hidden /> {t('offline')}
        </p>
      )}

      <ol className="mt-6 space-y-4">
        {a.exercises.map((e, ei) => {
          const prev = s.previous[e.slug] ?? []
          const linked = e.superset !== null && ei > 0 && a.exercises[ei - 1].superset === e.superset
          return (
            <li
              key={e.id}
              className={cx('card p-4', linked && 'border-l-cyan/60 border-l-4')}
              data-testid={`exercise-${e.slug}`}
            >
              <div className="flex items-start justify-between gap-2">
                <Link
                  href={`/train/exercises/${e.slug}`}
                  className="hover:text-volt text-[17px] font-semibold"
                >
                  {name(e.slug)}
                </Link>
                <div className="flex items-center gap-1">
                  {ei > 0 && (
                    <button
                      type="button"
                      title={t('superset')}
                      aria-label={t('superset')}
                      aria-pressed={linked}
                      onClick={() => s.toggleSuperset(e.id)}
                      className={cx('rounded-lg p-2', linked ? 'text-volt' : 'text-subtle')}
                    >
                      <Link2 size={16} />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={t('plates')}
                    onClick={() => setPlates(e.sets.at(-1)?.weightKg ?? 60)}
                    className="text-subtle rounded-lg p-2"
                  >
                    <Calculator size={16} />
                  </button>
                  <button
                    type="button"
                    aria-label={t('remove')}
                    onClick={() => {
                      // logged sets would be gone with one tap: ask only when there is something to lose
                      if (e.sets.some((x) => x.done) && !confirm(t('removeExerciseConfirm'))) return
                      s.removeExercise(e.id)
                    }}
                    className="text-subtle rounded-lg p-2 hover:text-[#ff9b9b]"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <table className="mt-3 w-full text-[14.5px]">
                <thead className="text-subtle font-mono text-[11.5px] uppercase">
                  <tr>
                    <th className="w-12 py-1 text-left font-normal">{t('set')}</th>
                    <th className="py-1 pl-1 text-left font-normal">{t('previous')}</th>
                    <th className="w-20 py-1 font-normal">{s.units}</th>
                    <th className="w-16 py-1 font-normal">{t('reps')}</th>
                    <th className="w-14 py-1 font-normal">{t('rpe')}</th>
                    <th className="w-10 py-1 font-normal">
                      <span className="sr-only">{t('done')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {e.sets.map((x, i) => {
                    const p = prev[i]
                    const isRecord = recordFlags[e.id]?.has(x.id)
                    const working = e.sets.slice(0, i + 1).filter((y) => y.type !== 'warmup').length
                    return (
                      <tr key={x.id} className={cx(x.done && 'bg-volt/[0.07]')}>
                        <td className="py-1">
                          {/* the closed select shows only the set mark (1, W, D, F); the full name is in the list */}
                          <span className="relative grid h-9 w-10 place-items-center rounded-lg font-mono text-[14px] hover:bg-white/[0.04]">
                            <span aria-hidden className={cx(x.type !== 'normal' && 'text-warn')}>
                              {TYPE_MARK[x.type] || working}
                            </span>
                            <select
                              aria-label={`${t('set')} ${working}: ${t(`type_${x.type}`)}`}
                              value={x.type}
                              onChange={(ev) => s.updateSet(e.id, x.id, { type: ev.target.value as SetType })}
                              className="absolute inset-0 cursor-pointer appearance-none opacity-0"
                            >
                              {TYPES.map((ty) => (
                                <option key={ty} value={ty}>
                                  {TYPE_MARK[ty] || '•'} {t(`type_${ty}`)}
                                </option>
                              ))}
                            </select>
                          </span>
                        </td>
                        <td className="text-subtle py-1 pl-1 font-mono text-[12.5px] whitespace-nowrap">
                          {p ? `${show(p.weightKg)} × ${p.reps}` : '—'}
                        </td>
                        <td className="py-1">
                          <SetNumberInput
                            aria-label={s.units}
                            inputMode="decimal"
                            className="field !px-2 !py-1.5 text-center"
                            value={show(x.weightKg)}
                            parse={(v) => parseWeight(v, lb)}
                            onValue={(weightKg) => s.updateSet(e.id, x.id, { weightKg })}
                          />
                        </td>
                        <td className="py-1 pl-1">
                          <SetNumberInput
                            aria-label={t('reps')}
                            inputMode="numeric"
                            className="field !px-2 !py-1.5 text-center"
                            value={x.reps === null ? '' : String(x.reps)}
                            parse={parseReps}
                            onValue={(reps) => s.updateSet(e.id, x.id, { reps })}
                          />
                        </td>
                        <td className="py-1 pl-1">
                          <SetNumberInput
                            aria-label={t('rpe')}
                            inputMode="decimal"
                            className="field !px-1 !py-1.5 text-center"
                            value={x.rpe === null ? '' : dec(x.rpe)}
                            parse={parseRpe}
                            onValue={(rpe) => s.updateSet(e.id, x.id, { rpe })}
                          />
                        </td>
                        <td className="py-1 pl-1">
                          <button
                            type="button"
                            aria-label={t('done')}
                            aria-pressed={x.done}
                            onClick={() => complete(e, x)}
                            className={cx(
                              'grid h-9 w-9 place-items-center rounded-lg border',
                              x.done ? 'border-volt bg-volt text-[#0c1400]' : 'border-line text-subtle',
                            )}
                            data-testid="set-done"
                          >
                            <Check size={16} />
                          </button>
                          {isRecord && (
                            <span className="text-warn mt-0.5 flex justify-center" data-testid="set-record">
                              <Trophy size={14} aria-hidden />
                              <span className="sr-only">{t('newRecord')}</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {(() => {
                const best = e.sets
                  .filter((x) => x.done && x.weightKg && x.reps && x.type !== 'warmup')
                  .map((x) => estimate1RM(x.weightKg!, x.reps!).value)
                return best.length ? (
                  <p className="text-subtle mt-2 font-mono text-[12px]">
                    {t('e1rm')}: {dec(lb ? toLb(Math.max(...best)) : Math.max(...best))} {s.units}
                  </p>
                ) : null
              })()}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => s.addSet(e.id)}
                  className="btn btn-ghost !py-1.5 !text-[14px]"
                  data-testid="add-set"
                >
                  <Plus size={15} aria-hidden /> {t('addSet')}
                </button>
                <input
                  aria-label={t('notes')}
                  placeholder={t('notes')}
                  value={e.notes}
                  onChange={(ev) => s.setExerciseNotes(e.id, ev.target.value)}
                  className="field !w-auto flex-1 !py-1.5 !text-[14px]"
                />
              </div>
            </li>
          )
        })}
      </ol>

      <button
        type="button"
        onClick={() => setPicker(true)}
        className="btn btn-ghost mt-4 w-full"
        data-testid="add-exercise"
      >
        <Plus size={16} aria-hidden /> {t('addExercise')}
      </button>
      <textarea
        aria-label={t('notes')}
        placeholder={t('notes')}
        value={a.notes}
        onChange={(e) => s.setNotes(e.target.value)}
        rows={2}
        className="field mt-4"
      />
      <button
        type="button"
        onClick={() => {
          if (confirm(t('discardConfirm'))) {
            s.discard()
            router.replace(home)
          }
        }}
        className="mt-6 text-[14px] text-[#ff9b9b] underline-offset-4 hover:underline"
      >
        {t('discard')}
      </button>

      {picker && (
        <ExercisePicker
          onClose={() => setPicker(false)}
          onPick={(slug) => {
            s.addExercise(slug)
            setPicker(false)
          }}
        />
      )}
      {plates !== null && <PlateCalculator initial={plates} onClose={() => setPlates(null)} />}
      <RestTimer />
    </div>
  )
}
