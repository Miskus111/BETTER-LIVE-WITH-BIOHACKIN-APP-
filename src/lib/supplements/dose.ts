/** A dose typed by the user, or null when it is not a positive number below a million (numeric(8,2)). */
export const validDose = (text: string): number | null => {
  const n = Number(text.trim().replace(',', '.'))
  return text.trim() !== '' && Number.isFinite(n) && n > 0 && n < 1_000_000 ? Math.round(n * 100) / 100 : null
}
