import { describe, expect, it } from 'vitest'
import { addWaterMl, waterGoal, WATER_DEFAULT } from './water'

describe('waterGoal', () => {
  it('is 35 ml per kg rounded to 100 ml, between 1.5 and 4 litres', () => {
    expect(waterGoal(80)).toBe(2800)
    expect(waterGoal(71)).toBe(2500)
    expect(waterGoal(30)).toBe(1500)
    expect(waterGoal(150)).toBe(4000)
  })
  it('falls back to the default without a weight', () => {
    expect(waterGoal(null)).toBe(WATER_DEFAULT)
    expect(waterGoal(0)).toBe(WATER_DEFAULT)
  })
})

describe('addWaterMl', () => {
  it('adds and takes back without going below zero or over the limit', () => {
    expect(addWaterMl(null, 250)).toBe(250)
    expect(addWaterMl(500, -250)).toBe(250)
    expect(addWaterMl(100, -250)).toBe(0)
    expect(addWaterMl(14900, 500)).toBe(15000)
  })
})
