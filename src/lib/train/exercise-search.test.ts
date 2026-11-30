import { describe, expect, it } from 'vitest'
import { EXERCISES } from '@/data/exercises'
import { searchExercises } from './exercise-search'

const names = (q: string) => searchExercises(EXERCISES, q, 'cs').map((e) => e.name.cs)

describe('exercise search', () => {
  it('understands Czech plurals and other endings', () => {
    expect(names('shyby').some((n) => /^Shyb/.test(n))).toBe(true)
    expect(names('dřepy').length).toBeGreaterThan(5)
    expect(names('tlaky').some((n) => /tlak/i.test(n))).toBe(true)
  })
  it('matches words in any order', () => {
    expect(names('dřep činka')).toContain('Dřep s velkou činkou na zádech')
  })
  it('puts names that start with the query first and also finds English names', () => {
    expect(names('mrtvý tah')[0]).toBe('Mrtvý tah')
    expect(names('squat').length).toBeGreaterThan(5)
  })
  it('every exercise is found by its own name', () => {
    expect(
      EXERCISES.filter((e) => !searchExercises(EXERCISES, e.name.cs, 'cs').slice(0, 10).includes(e)).map(
        (e) => e.name.cs,
      ),
    ).toEqual([])
  })
})
