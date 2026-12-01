'use client'

import Link from '@/components/ui/Link'
import { useTranslations } from 'next-intl'
import { Apple, Droplet, Dumbbell, HeartPulse, Plus, Scale, type LucideIcon } from 'lucide-react'
import { cx } from '@/lib/format'

/** What the central "+" button can log, with the screen that does it. */
export const QUICK_ADD: {
  href: string
  key: 'Workout' | 'Food' | 'Weight' | 'Water' | 'Checkin'
  icon: LucideIcon
  tone: string
}[] = [
  { href: '/train/session?new=1', key: 'Workout', icon: Dumbbell, tone: 'bg-volt text-[#0c1400]' },
  { href: '/eat', key: 'Food', icon: Apple, tone: 'bg-ember text-[#1d0a00]' },
  { href: '/body/weight', key: 'Weight', icon: Scale, tone: 'bg-white text-[#0b0f14]' },
  { href: '/today#water', key: 'Water', icon: Droplet, tone: 'bg-cyan text-[#031016]' },
  { href: '/today#checkin', key: 'Checkin', icon: HeartPulse, tone: 'bg-bio text-[#081200]' },
]

/** The round lime button in the middle of the mobile tab bar. */
export function QuickAddButton({
  open,
  onToggle,
  buttonRef,
}: {
  open: boolean
  onToggle: () => void
  buttonRef: React.Ref<HTMLButtonElement>
}) {
  const t = useTranslations('nav')
  return (
    <div className="flex items-start justify-center">
      <button
        type="button"
        ref={buttonRef}
        onClick={onToggle}
        aria-expanded={open}
        aria-controls="quick-add"
        aria-label={t('quickAdd')}
        data-testid="quick-add"
        className="bg-volt -mt-5 flex size-14 items-center justify-center rounded-full text-[#0c1400] shadow-[0_8px_24px_-6px_rgb(198_244_50/0.6)] ring-4 ring-[#07090c] transition active:scale-95"
      >
        <Plus size={28} strokeWidth={2.6} aria-hidden className={cx('transition', open && 'rotate-45')} />
      </button>
    </div>
  )
}

/** Bottom sheet with the four quick actions. */
export function QuickAddSheet() {
  const t = useTranslations('nav')
  return (
    <div
      id="quick-add"
      role="region"
      aria-label={t('quickAddTitle')}
      className="border-line bg-ink-2/95 fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 rounded-t-3xl border-t px-4 pt-4 pb-5 backdrop-blur-xl lg:hidden"
    >
      <p className="text-[15px] font-semibold">{t('quickAddTitle')}</p>
      <ul className="mt-3 grid grid-cols-2 gap-3">
        {QUICK_ADD.map((q) => (
          // five tiles in two columns: the last one spans the row
          <li key={q.key} className="last:col-span-2">
            <Link
              href={q.href}
              className="card flex h-full flex-col gap-3 p-4 transition hover:border-white/20"
              data-testid={`quick-${q.key.toLowerCase()}`}
            >
              <span className={cx('flex size-10 items-center justify-center rounded-2xl', q.tone)}>
                <q.icon size={20} strokeWidth={2.4} aria-hidden />
              </span>
              <span>
                <span className="block text-[15px] font-semibold">{t(`quick${q.key}`)}</span>
                <span className="text-subtle block text-[12.5px]">{t(`quick${q.key}Hint`)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
