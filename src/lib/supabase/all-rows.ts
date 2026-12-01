/** PostgREST returns at most this many rows per request, whatever `.limit()` asks for. */
export const API_ROWS = 1000

type Page<T> = PromiseLike<{ data: T[] | null; error: unknown }>

/**
 * Reads every row of a query page by page. `page(from, to)` must apply a fixed, unique order before
 * `.range(from, to)`, otherwise rows can repeat or go missing between pages. `maxRows` bounds the work;
 * when it is reached the result says `truncated` (there may be more rows). The first failed page is returned as `error`.
 */
export async function allRows<T>(
  page: (from: number, to: number) => Page<T>,
  maxRows = 20 * API_ROWS,
): Promise<{ data: T[]; error: unknown; truncated: boolean }> {
  const data: T[] = []
  for (let from = 0; from < maxRows; from += API_ROWS) {
    const size = Math.min(API_ROWS, maxRows - from)
    const { data: rows, error } = await page(from, from + size - 1)
    if (error) return { data, error, truncated: false }
    data.push(...(rows ?? []))
    if (!rows || rows.length < size) return { data, error: null, truncated: false }
  }
  return { data, error: null, truncated: true }
}
