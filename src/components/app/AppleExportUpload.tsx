'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Apple, Upload } from 'lucide-react'
import { importHealthFile } from '@/app/(app)/settings/health-actions'
import { appleExportText, summarizeAppleExport } from '@/lib/health/apple-export'
import { pragueDay } from '@/lib/dates'
import { cx } from '@/lib/format'

/**
 * The easiest way in from an iPhone: Health → profile → Export All Health Data, then pick the file here. It is
 * read on the device; only daily numbers for the last 62 days are sent.
 */
export function AppleExportUpload() {
  const t = useTranslations('health')
  const router = useRouter()
  const [busy, setBusy] = useState<number | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const read = async (file: File) => {
    setMsg(null)
    setBusy(0)
    try {
      const text = await appleExportText(file)
      // a year back: the weight and recovery charts are full after the first upload
      const { days } = await summarizeAppleExport(text, pragueDay(new Date()), 365, (chars) =>
        setBusy(Math.round(chars / 1e6)),
      )
      if (!days.length) {
        setMsg({ ok: false, text: t('appleEmpty') })
        return
      }
      // the import takes at most 62 days per call
      let saved = 0
      for (let i = 0; i < days.length; i += 62) {
        const r = await importHealthFile(days.slice(i, i + 62))
        if (!r.ok || !r.saved) {
          setMsg({ ok: false, text: saved ? t('applePartial', { days: saved }) : t('error') })
          if (saved) router.refresh()
          return
        }
        saved += r.saved.days
      }
      setMsg({ ok: true, text: t('appleSaved', { days: saved }) })
      router.refresh()
    } catch {
      setMsg({ ok: false, text: t('appleInvalid') })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="border-volt/40 bg-volt/[0.05] mt-4 rounded-2xl border p-4" data-testid="apple-export">
      <p className="flex items-center gap-2 text-[15px] font-semibold">
        <Apple size={17} aria-hidden /> {t('appleTitle')}
      </p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-[14px]">
        <li>{t('apple1')}</li>
        <li>{t('apple2')}</li>
        <li>{t('apple3')}</li>
      </ol>
      <label
        className={cx(
          'btn btn-primary mt-3 w-full cursor-pointer !py-2.5',
          busy !== null && 'pointer-events-none opacity-60',
        )}
      >
        <Upload size={16} aria-hidden /> {busy === null ? t('applePick') : t('appleBusy', { mb: busy })}
        <input
          type="file"
          accept=".zip,.xml,application/zip,text/xml,application/xml"
          className="sr-only"
          data-testid="apple-export-input"
          disabled={busy !== null}
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) void read(f)
          }}
        />
      </label>
      {msg && (
        <p
          role="status"
          className={cx('mt-2 text-[13.5px]', msg.ok ? 'text-bio' : 'text-[#ff9b9b]')}
          data-testid="apple-export-msg"
        >
          {msg.text}
        </p>
      )}
      <p className="text-subtle mt-2 text-[12px]">{t('applePrivacy')}</p>
    </div>
  )
}
