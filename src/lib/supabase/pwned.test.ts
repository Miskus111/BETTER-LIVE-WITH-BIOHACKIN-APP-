import { describe, expect, it } from 'vitest'
import { PWNED_API, pwnedCount } from './pwned'

// SHA-1("password") = 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8
const answer = (body: string, status = 200) => {
  const asked: string[] = []
  const fetcher = (async (url: string) => {
    asked.push(url)
    return new Response(body, { status })
  }) as unknown as typeof fetch
  return { fetcher, asked }
}

describe('pwnedCount', () => {
  it('sends only the first 5 characters of the hash and finds the rest in the answer', async () => {
    const { fetcher, asked } = answer(
      '0018A45C4D1DEF81644B54AB7F969B88D65:1\r\n1E4C9B93F3F0682250B6CF8331B7EE68FD8:9659365\r\n',
    )
    expect(await pwnedCount('password', fetcher)).toBe(9659365)
    expect(asked).toEqual([PWNED_API + '5BAA6'])
  })

  it('a password not in the answer was never seen; padding lines count 0', async () => {
    expect(await pwnedCount('password', answer('0018A45C4D1DEF81644B54AB7F969B88D65:3\n').fetcher)).toBe(0)
    expect(await pwnedCount('password', answer('1E4C9B93F3F0682250B6CF8331B7EE68FD8:0\n').fetcher)).toBe(0)
  })

  it('an unavailable service does not block (null), whether it errors or answers badly', async () => {
    expect(await pwnedCount('password', answer('', 503).fetcher)).toBeNull()
    const down = (async () => {
      throw new TypeError('fetch failed')
    }) as unknown as typeof fetch
    expect(await pwnedCount('password', down)).toBeNull()
  })
})
