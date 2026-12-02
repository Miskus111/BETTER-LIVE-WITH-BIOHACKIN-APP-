'use client'

import { useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Apple, Check, Copy, FileUp, HeartPulse, KeyRound, Smartphone, Unplug } from 'lucide-react'
import { createHealthToken, importHealthFile, revokeHealthToken } from '@/app/(app)/settings/health-actions'
import { csvToObjects } from '@/lib/health/import'
import { AppleExportUpload } from '@/components/app/AppleExportUpload'
import { useSafeTransition } from '@/lib/useSafeTransition'
import { cx } from '@/lib/format'
import { useHydrated } from '@/lib/useHydrated'

const EXAMPLE = `{
  "date": "2026-12-01",
  "steps": 8123,
  "sleep_hours": 7.4,
  "resting_hr": 58,
  "hrv_ms": 45,
  "water_ml": 1800,
  "weight_kg": 81.2
}`

const EXPORT_EXAMPLE = `{
  "ok": true,
  "date": "2026-12-01",
  "workouts": [{ "name": "Push", "kind": "strength",
    "start": "…", "end": "…", "minutes": 52 }],
  "nutrition": { "kcal": 2150, "protein_g": 142,
    "carbs_g": 210, "fat_g": 70, "fiber_g": 28 },
  "water_ml": 2250
}`

/** Settings: connect Apple Health (iOS Shortcuts) or Health Connect (Android automation), or import a file. */
export function HealthConnect({
  connected: initial,
  lastImport = null,
}: {
  connected: boolean
  /** when the last data arrived (ISO) and how many days it carried */
  lastImport?: { at: string; days: number } | null
}) {
  const t = useTranslations('health')
  const dateLocale = useLocale() === 'en' ? 'en-GB' : 'cs-CZ'
  const [connected, setConnected] = useState(initial)
  const [token, setToken] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [tab, setTab] = useState<'ios' | 'android' | 'file'>('ios')
  const [pending, start] = useSafeTransition(() => setMsg({ ok: false, text: t('error') }))
  // the full address only after hydration: the server doesn't know which host the page is open on
  const hydrated = useHydrated()
  const endpoint = `${hydrated ? window.location.origin : ''}/api/health/import`
  const exportEndpoint = `${hydrated ? window.location.origin : ''}/api/health/export?date=RRRR-MM-DD`

  const copy = async (what: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(what)
      setTimeout(() => setCopied(null), 2000)
    } catch {
      setCopied(null)
    }
  }

  const copyButton = (what: string, text: string) => (
    <button
      type="button"
      onClick={() => copy(what, text)}
      className="btn btn-ghost shrink-0 !px-3 !py-1.5 text-[13px]"
      data-testid={`copy-${what}`}
    >
      {copied === what ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
      {copied === what ? t('copied') : t('copy')}
    </button>
  )

  return (
    <section
      id="health"
      className="card mt-4 scroll-mt-20 p-5"
      aria-labelledby="health-title"
      data-testid="health-connect"
    >
      <h2 id="health-title" className="eyebrow mb-1 flex items-center gap-1.5">
        <HeartPulse size={14} aria-hidden /> {t('title')}
      </h2>
      <p className="text-muted text-[14px]">{t('intro')}</p>
      <AppleExportUpload />
      <h3 className="mt-6 text-[15px] font-semibold">{t('autoTitle')}</h3>
      <p className="text-subtle text-[13px]">{t('autoHint')}</p>

      <p
        className={cx(
          'mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-bold',
          connected ? 'bg-volt/15 text-volt' : 'text-subtle bg-white/[0.06]',
        )}
        data-testid="health-status"
      >
        {connected ? t('statusOn') : t('statusOff')}
      </p>
      {connected && (
        <p className="text-subtle mt-2 text-[13px]" data-testid="health-last">
          {lastImport
            ? t('lastImport', {
                when: new Date(lastImport.at).toLocaleString(dateLocale, {
                  day: 'numeric',
                  month: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  timeZone: 'Europe/Prague',
                }),
                days: lastImport.days,
              })
            : t('lastImportNone')}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-primary !py-2"
          disabled={pending}
          data-testid="health-create-token"
          onClick={() =>
            start(async () => {
              setMsg(null)
              const r = await createHealthToken()
              if (r.ok && r.token) {
                setToken(r.token)
                setConnected(true)
              } else
                setMsg({ ok: false, text: r.error === 'not_configured' ? t('notConfigured') : t('error') })
            })
          }
        >
          <KeyRound size={15} aria-hidden /> {connected ? t('newToken') : t('createToken')}
        </button>
        {connected && (
          <button
            type="button"
            className="btn btn-ghost !py-2"
            disabled={pending}
            data-testid="health-revoke"
            onClick={() => {
              if (!window.confirm(t('revokeConfirm'))) return
              start(async () => {
                const r = await revokeHealthToken()
                if (r.ok) {
                  setConnected(false)
                  setToken(null)
                  setMsg({ ok: true, text: t('revoked') })
                } else setMsg({ ok: false, text: t('error') })
              })
            }}
          >
            <Unplug size={15} aria-hidden /> {t('revoke')}
          </button>
        )}
      </div>

      {token && (
        <div className="border-volt/40 bg-volt/[0.05] mt-4 rounded-2xl border p-4" data-testid="health-token">
          <p className="text-[13.5px] font-semibold">{t('tokenOnce')}</p>
          <div className="mt-2 flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg bg-black/40 px-2.5 py-1.5 text-[12.5px]">
              {token}
            </code>
            {copyButton('token', token)}
          </div>
          <p className="text-subtle mt-3 text-[12.5px]">{t('headerHint')}</p>
          <div className="mt-1 flex items-center gap-2">
            <code
              className="min-w-0 flex-1 truncate rounded-lg bg-black/40 px-2.5 py-1.5 text-[12.5px]"
              data-testid="health-header"
            >
              Authorization: Bearer {token}
            </code>
            {copyButton('header', `Bearer ${token}`)}
          </div>
          <button
            type="button"
            className="btn btn-ghost mt-3 !py-1.5 text-[13.5px]"
            disabled={pending}
            data-testid="health-ping"
            onClick={() =>
              start(async () => {
                // the same request a Shortcut sends, with no values: checks key, consent and the database
                // and notes the time, without storing any health data
                const res = await fetch('/api/health/import', {
                  method: 'POST',
                  headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
                  body: JSON.stringify({ ping: true }),
                }).catch(() => null)
                const ok = res?.ok && ((await res.json().catch(() => null)) as { ok?: boolean } | null)?.ok
                setMsg(ok ? { ok: true, text: t('pingOk') } : { ok: false, text: t('pingFail') })
              })
            }
          >
            {t('ping')}
          </button>
        </div>
      )}

      <div className="mt-4 flex items-center gap-2">
        <code className="text-subtle min-w-0 flex-1 truncate text-[12.5px]" data-testid="health-endpoint">
          POST {endpoint}
        </code>
        {copyButton('endpoint', endpoint)}
      </div>

      <div
        className="border-line mt-5 flex rounded-full border p-0.5 text-[13px]"
        role="tablist"
        aria-label={t('autoTitle')}
      >
        {(
          [
            ['ios', Apple, t('tabIos')],
            ['android', Smartphone, t('tabAndroid')],
            ['file', FileUp, t('tabFile')],
          ] as const
        ).map(([k, Icon, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            id={`health-tab-${k}-btn`}
            aria-selected={tab === k}
            aria-controls={`health-panel-${k}`}
            onClick={() => setTab(k)}
            className={cx(
              'flex flex-1 items-center justify-center gap-1.5 rounded-full px-2 py-1.5',
              tab === k ? 'bg-volt font-semibold text-[#0c1400]' : 'text-muted',
            )}
            data-testid={`health-tab-${k}`}
          >
            <Icon size={14} aria-hidden /> {label}
          </button>
        ))}
      </div>

      {tab === 'ios' && (
        <ol
          className="mt-4 list-decimal space-y-2 pl-5 text-[14px]"
          data-testid="health-ios"
          id="health-panel-ios"
          role="tabpanel"
          aria-labelledby="health-tab-ios-btn"
        >
          {(['ios1', 'ios2', 'ios3', 'ios4', 'ios5', 'ios6'] as const).map((k) => (
            <li key={k}>{t(k)}</li>
          ))}
        </ol>
      )}
      {tab === 'android' && (
        <ol
          className="mt-4 list-decimal space-y-2 pl-5 text-[14px]"
          data-testid="health-android"
          id="health-panel-android"
          role="tabpanel"
          aria-labelledby="health-tab-android-btn"
        >
          {(['android1', 'android2', 'android3', 'android4'] as const).map((k) => (
            <li key={k}>{t(k)}</li>
          ))}
        </ol>
      )}
      {tab !== 'file' && (
        <>
          <p className="text-subtle mt-4 text-[13px]">{t('exampleTitle')}</p>
          <pre className="mt-1 overflow-x-auto rounded-xl bg-black/40 p-3 text-[12.5px] leading-relaxed">
            {EXAMPLE}
          </pre>
          <p className="text-subtle mt-2 text-[12.5px]">{t('fieldsHint')}</p>
          <div className="border-line mt-5 border-t pt-4" data-testid="health-export">
            <p className="text-[14px] font-semibold">{t('exportTitle')}</p>
            <p className="text-muted mt-1 text-[13.5px]">{t('exportIntro')}</p>
            <div className="mt-2 flex items-center gap-2">
              <code
                className="text-subtle min-w-0 flex-1 truncate text-[12.5px]"
                data-testid="health-export-endpoint"
              >
                GET {exportEndpoint}
              </code>
              {copyButton('export', exportEndpoint)}
            </div>
            <pre className="mt-2 overflow-x-auto rounded-xl bg-black/40 p-3 text-[12.5px] leading-relaxed">
              {EXPORT_EXAMPLE}
            </pre>
          </div>
        </>
      )}
      {tab === 'file' && (
        <div
          className="mt-4"
          data-testid="health-file"
          id="health-panel-file"
          role="tabpanel"
          aria-labelledby="health-tab-file-btn"
        >
          <p className="text-[14px]">{t('fileIntro')}</p>
          <label className="border-line hover:border-volt/60 mt-3 block cursor-pointer rounded-xl border border-dashed p-5 text-center">
            <FileUp className="text-volt mx-auto" size={22} aria-hidden />
            <span className="mt-1 block text-[14px] font-semibold">{t('filePick')}</span>
            <span className="text-subtle block text-[12.5px]">{t('fileFormats')}</span>
            <input
              type="file"
              accept=".csv,.json,.txt,text/csv,application/json"
              className="sr-only"
              data-testid="health-file-input"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (!f) return
                if (f.size > 2_000_000) return setMsg({ ok: false, text: t('fileTooBig') })
                const text = await f.text()
                let body: unknown
                try {
                  body = f.name.toLowerCase().endsWith('.json') ? JSON.parse(text) : csvToObjects(text)
                } catch {
                  return setMsg({ ok: false, text: t('fileInvalid') })
                }
                // nothing to send (a header row only, an empty list)
                if (Array.isArray(body) && body.length === 0)
                  return setMsg({ ok: false, text: t('fileInvalid') })
                start(async () => {
                  const r = await importHealthFile(body)
                  setMsg(
                    r.ok && r.saved
                      ? { ok: true, text: t('fileSaved', { days: r.saved.days, skipped: r.skipped ?? 0 }) }
                      : {
                          ok: false,
                          text: r.error === 'empty' || r.error === 'invalid' ? t('fileInvalid') : t('error'),
                        },
                  )
                })
              }}
            />
          </label>
        </div>
      )}

      {msg && (
        <p
          role="status"
          className={cx('mt-3 text-[13.5px]', msg.ok ? 'text-bio' : 'text-[#ff9b9b]')}
          data-testid="health-msg"
        >
          {msg.text}
        </p>
      )}
      <p className="text-subtle mt-4 text-[12.5px]">{t('privacy')}</p>
    </section>
  )
}
