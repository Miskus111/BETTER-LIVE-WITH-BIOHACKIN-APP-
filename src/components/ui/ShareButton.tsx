'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Check, Share2 } from 'lucide-react'
import { cx } from '@/lib/format'

/**
 * Shares a short text through the phone's share sheet (messages, chat apps, a coach); where the browser has
 * none, the text goes to the clipboard. Closing the share sheet is not an error.
 */
export function ShareButton({ title, text, className }: { title: string; text: string; className?: string }) {
  const t = useTranslations('common')
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className={cx('btn btn-ghost !py-2', className)}
      data-testid="share"
      onClick={async () => {
        if (typeof navigator.share === 'function') {
          try {
            await navigator.share({ title, text })
            return
          } catch (e) {
            if (e instanceof Error && e.name === 'AbortError') return
          }
        }
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
          setTimeout(() => setCopied(false), 2000)
        } catch {
          setCopied(false)
        }
      }}
    >
      {copied ? <Check size={15} aria-hidden /> : <Share2 size={15} aria-hidden />}
      {copied ? t('copied') : t('share')}
    </button>
  )
}
