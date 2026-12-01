'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Check, Download, HeartPulse, X } from 'lucide-react'
import Link from '@/components/ui/Link'
import { useHydrated } from '@/lib/useHydrated'

const DISMISS_KEY = 'blwb-setup-dismissed-v1'

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

const installed = () =>
  window.matchMedia?.('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent)

const read = () => {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Today: two steps that make the web app feel native — put it on the home screen (Android: the browser's install
 * prompt; iPhone: Share → Add to Home Screen) and connect Apple Health / Health Connect. Done steps disappear;
 * the card can be closed for good (this device).
 */
export function SetupCard({ healthConnected }: { healthConnected: boolean }) {
  const t = useTranslations('appSetup')
  const hydrated = useHydrated()
  const [prompt, setPrompt] = useState<InstallEvent | null>(null)
  const [closed, setClosed] = useState(false)
  const [justInstalled, setJustInstalled] = useState(false)

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setPrompt(e as InstallEvent)
    }
    const onInstalled = () => setJustInstalled(true)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (!hydrated || closed || read()) return null
  const appDone = justInstalled || installed()
  if (appDone && healthConnected) return null

  return (
    <section className="card relative mt-3 p-5" aria-labelledby="setup-title" data-testid="setup-card">
      <button
        type="button"
        aria-label={t('close')}
        className="text-subtle hover:text-fg absolute top-3 right-3 rounded-lg p-1.5"
        data-testid="setup-close"
        onClick={() => {
          try {
            localStorage.setItem(DISMISS_KEY, '1')
          } catch {
            // private mode: closed for this visit only
          }
          setClosed(true)
        }}
      >
        <X size={16} aria-hidden />
      </button>
      <h2 id="setup-title" className="text-[16px] font-semibold">
        {t('title')}
      </h2>
      <ul className="mt-3 space-y-3">
        <li className="flex items-start gap-3" data-testid="setup-install">
          <span className="bg-volt/15 text-volt grid size-9 shrink-0 place-items-center rounded-xl">
            {appDone ? <Check size={17} aria-hidden /> : <Download size={17} aria-hidden />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14.5px] font-semibold">{t('installTitle')}</span>
            {appDone ? (
              <span className="text-subtle block text-[13px]">{t('installDone')}</span>
            ) : prompt ? (
              <button
                type="button"
                className="btn btn-primary mt-2 !py-1.5 text-[13.5px]"
                data-testid="setup-install-button"
                onClick={async () => {
                  await prompt.prompt()
                  const { outcome } = await prompt.userChoice
                  if (outcome === 'accepted') setJustInstalled(true)
                  setPrompt(null)
                }}
              >
                {t('installButton')}
              </button>
            ) : (
              <span className="text-subtle block text-[13px]" data-testid="setup-install-hint">
                {isIos() ? t('installIos') : t('installOther')}
              </span>
            )}
          </span>
        </li>
        <li className="flex items-start gap-3" data-testid="setup-health">
          <span className="bg-volt/15 text-volt grid size-9 shrink-0 place-items-center rounded-xl">
            {healthConnected ? <Check size={17} aria-hidden /> : <HeartPulse size={17} aria-hidden />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14.5px] font-semibold">{t('healthTitle')}</span>
            {healthConnected ? (
              <span className="text-subtle block text-[13px]">{t('healthDone')}</span>
            ) : (
              <Link href="/settings#health" className="link text-[13.5px]" data-testid="setup-health-link">
                {t('healthLink')} →
              </Link>
            )}
          </span>
        </li>
      </ul>
    </section>
  )
}
