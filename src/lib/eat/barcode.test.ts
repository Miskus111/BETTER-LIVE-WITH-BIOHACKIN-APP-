import { describe, expect, it } from 'vitest'
import { isBarcode, offToFood, scannedEntry } from './barcode'

describe('isBarcode', () => {
  it('accepts valid EAN-13 / EAN-8 and refuses a wrong check digit or junk', () => {
    expect(isBarcode('4006381333931')).toBe(true)
    expect(isBarcode('96385074')).toBe(true)
    expect(isBarcode('4006381333932')).toBe(false)
    expect(isBarcode('12345')).toBe(false)
    expect(isBarcode('abc')).toBe(false)
  })
})

describe('offToFood', () => {
  it('reads the local name, brand, per-100 g values and the serving', () => {
    const f = offToFood(
      '8594004120017',
      {
        product_name: 'Yogurt',
        product_name_cs: 'Bílý jogurt',
        brands: 'Olma, Danone',
        serving_quantity: '150',
        nutriments: { 'energy-kcal_100g': 61, proteins_100g: '3,5', fat_100g: 3, carbohydrates_100g: 4.7 },
      },
      'cs',
    )
    expect(f).toEqual({
      barcode: '8594004120017',
      name: 'Bílý jogurt',
      brand: 'Olma',
      kcal: 61,
      protein: 3.5,
      fat: 3,
      carbs: 4.7,
      fiber: 0,
      servingG: 150,
    })
  })
  it('converts kJ, and refuses a product without a name or energy', () => {
    expect(offToFood('1', { product_name: 'X', nutriments: { 'energy-kj_100g': 418.4 } }, 'en')?.kcal).toBe(
      100,
    )
    expect(offToFood('1', { nutriments: { 'energy-kcal_100g': 50 } }, 'en')).toBeNull()
    expect(offToFood('1', { product_name: 'X', nutriments: {} }, 'en')).toBeNull()
    expect(offToFood('1', { product_name: 'X', nutriments: { 'energy-kcal_100g': 2000 } }, 'en')).toBeNull()
    expect(offToFood('1', null, 'en')).toBeNull()
  })
})

describe('scannedEntry', () => {
  it('scales per-100 g values to the eaten grams', () => {
    const f = offToFood(
      '1',
      { product_name: 'Jogurt', brands: 'Olma', nutriments: { 'energy-kcal_100g': 61, proteins_100g: 3.5 } },
      'cs',
    )!
    expect(scannedEntry(f, 150)).toEqual({
      title: 'Jogurt (Olma)',
      grams: 150,
      kcal: 92,
      protein_g: 5.3,
      fat_g: 0,
      carbs_g: 0,
      fiber_g: 0,
    })
  })
})
