import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) && !f.includes('.test.') ? [p] : []
  })

describe('database queries', () => {
  it('never keep the oldest rows: an ascending order with a limit drops the newest (weight, pain, labs once did)', () => {
    const bad: string[] = []
    for (const f of files('src')) {
      const s = readFileSync(f, 'utf8')
      for (const m of s.matchAll(/\.order\(([^)]*)\)[\s\S]{0,80}?\.limit\(/g))
        if (!m[1].includes('ascending: false')) bad.push(`${f}:${s.slice(0, m.index).split('\n').length}`)
    }
    expect(bad).toEqual([])
  })

  it('never ask for more than the API returns: a limit above 1000 silently gets 1000 (progress once lost sets)', () => {
    const bad: string[] = []
    for (const f of files('src'))
      for (const m of readFileSync(f, 'utf8').matchAll(/\.limit\((\d+)\)/g))
        if (Number(m[1]) > 1000) bad.push(`${f}: limit(${m[1]}), use allRows`)
    expect(bad).toEqual([])
  })
})
