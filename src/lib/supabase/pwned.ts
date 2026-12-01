/**
 * Has this password appeared in a known data breach? Supabase checks this only on paid plans, so the forms ask
 * Have I Been Pwned themselves: only the first 5 characters of the password's SHA-1 leave the browser
 * (k-anonymity), padded so the answer's size says nothing either. https://haveibeenpwned.com/API/v3#PwnedPasswords
 */
export const PWNED_API = 'https://api.pwnedpasswords.com/range/'

async function sha1Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
}

/**
 * How many times the password appears in known breaches (0: never). `null` when the service can't be asked
 * (offline, slow, blocked): signing up must not depend on a third party being up.
 */
export async function pwnedCount(password: string, fetcher: typeof fetch = fetch): Promise<number | null> {
  try {
    const hash = await sha1Hex(password)
    const res = await fetcher(PWNED_API + hash.slice(0, 5), {
      headers: { 'Add-Padding': 'true' },
      signal: AbortSignal.timeout(4000),
    })
    if (!res.ok) return null
    const suffix = hash.slice(5)
    for (const line of (await res.text()).split('\n')) {
      const [s, n] = line.trim().split(':')
      if (s === suffix) return Number(n) || 0 // padding lines carry a count of 0
    }
    return 0
  } catch {
    return null
  }
}
