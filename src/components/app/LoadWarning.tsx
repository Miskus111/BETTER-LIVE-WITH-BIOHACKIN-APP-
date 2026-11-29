import { getTranslations } from 'next-intl/server'

/** Shown when a page's data didn't load in full: an empty list must not look like "you have no data". */
export async function LoadWarning({ failed }: { failed: boolean }) {
  if (!failed) return null
  const t = await getTranslations('common')
  return (
    <p role="alert" className="mt-3 text-[14px] text-[#ff9b9b]" data-testid="load-warning">
      {t('loadError')}
    </p>
  )
}
