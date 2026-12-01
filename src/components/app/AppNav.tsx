'use client'

import Link from '@/components/ui/Link'
import { usePathname } from 'next/navigation'
import { useRef, useState } from 'react'
import { useEscape } from '@/lib/dialog'
import { useTranslations } from 'next-intl'
import { BookOpen, Dumbbell, LogOut, Menu, X } from 'lucide-react'
import { SECONDARY, TABS, type NavItem } from '@/lib/app-nav'
import { cx } from '@/lib/format'
import { Logo } from '@/components/layout/Logo'
import { signOut } from '@/app/(auth)/actions'
import { LanguageSwitch } from './LanguageSwitch'
import { QuickAddButton, QuickAddSheet } from './QuickAdd'

const active = (path: string, href: string) => path === href || path.startsWith(`${href}/`)

function SideLink({ item, path }: { item: NavItem; path: string }) {
  const t = useTranslations('nav')
  const on = active(path, item.href)
  return (
    <Link
      href={item.href}
      aria-current={on ? 'page' : undefined}
      className={cx(
        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition',
        on ? 'bg-volt/10 text-fg font-semibold' : 'text-muted hover:text-fg hover:bg-white/[0.04]',
      )}
    >
      <item.icon size={18} className={on ? 'text-volt' : undefined} aria-hidden />
      {t(item.key)}
    </Link>
  )
}

/** Desktop: left sidebar. */
export function Sidebar() {
  const path = usePathname()
  const t = useTranslations('common')
  const tn = useTranslations('nav')
  return (
    <aside className="border-line bg-ink-2/60 sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r px-4 py-5 lg:flex">
      <Link href="/today" className="px-2" aria-label="BLWB — Better Live with Biohacking">
        <Logo />
      </Link>
      <Link href="/train/session?new=1" className="btn btn-primary mt-6 w-full">
        <Dumbbell size={17} strokeWidth={2.4} aria-hidden /> {tn('quickWorkout')}
      </Link>
      <nav className="mt-6 flex flex-col gap-1" aria-label="App">
        {TABS.map((i) => (
          <SideLink key={i.href} item={i} path={path} />
        ))}
        <div className="border-line my-3 border-t" />
        {SECONDARY.map((i) => (
          <SideLink key={i.href} item={i} path={path} />
        ))}
        <div className="border-line my-3 border-t" />
        <LearnLink />
      </nav>
      <div className="mt-auto flex items-center justify-between gap-2 px-2">
        <LanguageSwitch />
        <form action={signOut}>
          <button type="submit" className="text-muted hover:text-fg flex items-center gap-1.5 text-[13.5px]">
            <LogOut size={15} aria-hidden /> {t('signOut')}
          </button>
        </form>
      </div>
    </aside>
  )
}

/** Mobile: top bar + bottom tab bar. */
export function MobileNav() {
  const path = usePathname()
  const t = useTranslations('nav')
  const tc = useTranslations('common')
  const [open, setOpen] = useState(false)
  // Escape closes the More panel and puts the keyboard back on its button
  const moreButton = useRef<HTMLButtonElement>(null)
  useEscape(() => {
    setOpen(false)
    moreButton.current?.focus()
  }, open)
  // the quick-add sheet: Escape closes it and puts the keyboard back on the + button
  const [quick, setQuick] = useState(false)
  const quickButton = useRef<HTMLButtonElement>(null)
  useEscape(() => {
    setQuick(false)
    quickButton.current?.focus()
  }, quick)
  const [menuPath, setMenuPath] = useState(path)
  if (menuPath !== path) {
    setMenuPath(path)
    setOpen(false)
    setQuick(false)
  }
  return (
    <>
      <header className="border-line bg-ink/85 sticky top-0 z-30 flex h-14 items-center justify-between border-b px-4 backdrop-blur-xl lg:hidden">
        <Link href="/today" aria-label="BLWB — Better Live with Biohacking">
          <Logo size={24} gradientId="logo-g-mobile" />
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitch />
          <button
            type="button"
            ref={moreButton}
            onClick={() => {
              setOpen((o) => !o)
              setQuick(false)
            }}
            aria-expanded={open}
            aria-controls="app-more"
            className="text-muted hover:text-fg flex items-center gap-1.5 rounded-full p-2 text-[14px]"
          >
            {open ? <X size={19} aria-hidden /> : <Menu size={19} aria-hidden />}
            {t('more')}
          </button>
        </div>
      </header>
      {open && (
        <div
          id="app-more"
          className="border-line bg-ink/95 fixed inset-x-0 top-14 bottom-0 z-30 overflow-y-auto border-t px-4 pt-3 pb-24 backdrop-blur-xl lg:hidden"
        >
          <nav className="flex flex-col gap-1" aria-label={t('more')}>
            {SECONDARY.map((i) => (
              <SideLink key={i.href} item={i} path={path} />
            ))}
            <div className="border-line my-3 border-t" />
            <LearnLink />
          </nav>
          <form action={signOut} className="mt-4 px-3">
            <button type="submit" className="text-muted hover:text-fg flex items-center gap-1.5 text-[15px]">
              <LogOut size={16} aria-hidden /> {tc('signOut')}
            </button>
          </form>
        </div>
      )}
      {quick && (
        <>
          {/* dimmed page behind the sheet; a tap on it closes the sheet (keyboard: Escape or the + button) */}
          <div
            aria-hidden
            onClick={() => setQuick(false)}
            className="fixed inset-0 z-30 bg-black/55 backdrop-blur-[2px] lg:hidden"
          />
          <QuickAddSheet />
        </>
      )}
      <nav
        aria-label="App"
        className="border-line bg-ink/90 fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        {TABS.slice(0, 2).map((i) => (
          <Tab key={i.href} item={i} on={active(path, i.href)} />
        ))}
        <QuickAddButton
          open={quick}
          buttonRef={quickButton}
          onToggle={() => {
            setQuick((q) => !q)
            setOpen(false)
          }}
        />
        {TABS.slice(2).map((i) => (
          <Tab key={i.href} item={i} on={active(path, i.href)} />
        ))}
      </nav>
    </>
  )
}

function Tab({ item, on }: { item: NavItem; on: boolean }) {
  const t = useTranslations('nav')
  return (
    <Link
      href={item.href}
      aria-current={on ? 'page' : undefined}
      className={cx(
        'flex flex-col items-center gap-1 py-2.5 text-[12px]',
        on ? 'text-volt font-semibold' : 'text-muted',
      )}
    >
      <item.icon size={21} strokeWidth={on ? 2.4 : 2} aria-hidden />
      {t(item.key)}
    </Link>
  )
}

/** Back to the public education pages (body, nutrients, foods, supplements). */
function LearnLink() {
  const t = useTranslations('nav')
  return (
    <Link
      href="/"
      className="text-muted hover:text-fg flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition hover:bg-white/[0.04]"
    >
      <BookOpen size={18} aria-hidden />
      {t('learn')}
    </Link>
  )
}
