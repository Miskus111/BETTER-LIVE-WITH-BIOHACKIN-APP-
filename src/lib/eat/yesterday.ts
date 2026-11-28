import { dayBefore } from '@/lib/dates'

/**
 * Yesterday's entries of one meal, for logging the same again in one tap. Titles are `name|food id`; entries
 * without a known food (typed by hand) or without an amount are left out.
 */
export function yesterdaysMeal<
  R extends { logged_on: string; meal: string; title: string; grams: number | string },
>(rows: R[], meal: string, today: string, known: (id: string) => boolean): { id: string; grams: number }[] {
  const yesterday = dayBefore(today, 1)
  return rows
    .filter((r) => r.logged_on === yesterday && r.meal === meal)
    .map((r) => ({ id: r.title.split('|')[1] ?? '', grams: Number(r.grams) }))
    .filter((x) => x.id && known(x.id) && x.grams > 0)
}
