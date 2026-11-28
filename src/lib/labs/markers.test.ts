import { describe, expect, it } from 'vitest'
import { flagFor, matchMarker, normalizeRow, MARKER_BY_KEY } from './markers'
import { parseLabText } from './parse-text'

describe('marker matching', () => {
  it('matches Czech, English and abbreviated names', () => {
    expect(matchMarker('Glukóza')?.key).toBe('glucose')
    expect(matchMarker('S-Glukóza')?.key).toBe('glucose')
    expect(matchMarker('25-OH vitamin D')?.key).toBe('vitd')
    expect(matchMarker('HDL-cholesterol')?.key).toBe('hdl')
    expect(matchMarker('Feritin')?.key).toBe('ferritin')
    expect(matchMarker('Nonsense value')).toBeNull()
  })
})

describe('unit conversion and flags', () => {
  it('converts US units to SI and converts the lab range with it', () => {
    const r = normalizeRow({ name: 'Glucose', value: 90, unit: 'mg/dL', ref_low: 70, ref_high: 99 })
    expect(r.unit).toBe('mmol/L')
    expect(r.value).toBeCloseTo(5.0, 1)
    expect(r.ref_high).toBeCloseTo(5.49, 1)
    expect(r.flag).toBe('normal')
  })
  it('converts vitamin D ng/mL to nmol/L', () => {
    expect(normalizeRow({ name: 'Vitamin D', value: 20, unit: 'ng/mL' }).value).toBeCloseTo(49.9, 1)
  })
  it('converts HbA1c % to IFCC mmol/mol', () => {
    expect(normalizeRow({ name: 'HbA1c', value: 6.5, unit: '%' }).value).toBeCloseTo(47.5, 0)
  })
  it('marks unknown units for review instead of guessing', () => {
    const r = normalizeRow({ name: 'Ferritin', value: 40, unit: 'furlongs' })
    expect(r.needsReview).toBe(true)
    expect(r.flag).toBeNull()
  })
  it('lab range wins over the generic one; critical overrides everything', () => {
    expect(flagFor(MARKER_BY_KEY.ferritin, 25, 15, 150)).toBe('normal')
    expect(flagFor(MARKER_BY_KEY.ferritin, 25)).toBe('low')
    expect(flagFor(MARKER_BY_KEY.potassium, 6.8, 3.5, 5.1)).toBe('critical')
  })
})

describe('text parser', () => {
  it('reads a typical Czech lab printout', () => {
    const rows = parseLabText(`
S-Glukóza      5,9   mmol/l   3,9 - 5,6   H
S-Cholesterol  4,8   mmol/l   < 5,0
HDL cholesterol 1,4 mmol/l  1,0 - 2,1
Vitamin B12   350 pmol/l  145 - 569
25-OH vitamin D 42 nmol/l 75 - 250
Feritin 12 ug/l 30-300
Poznámka: odběr nalačno
`)
    const by = Object.fromEntries(rows.map((r) => [r.marker, r]))
    expect(by.glucose).toMatchObject({ value: 5.9, ref_low: 3.9, ref_high: 5.6, flag: 'high' })
    expect(by.chol_total).toMatchObject({ value: 4.8, ref_high: 5, flag: 'normal' })
    expect(by.b12.value).toBe(350)
    expect(by.vitd.flag).toBe('low')
    expect(by.ferritin.flag).toBe('low')
    expect(rows).toHaveLength(6)
  })
})

describe('review fixes', () => {
  it('Czech "Cholesterol HDL/LDL" labels map to HDL/LDL, not total cholesterol', () => {
    expect(matchMarker('Cholesterol HDL')?.key).toBe('hdl')
    expect(matchMarker('Cholesterol LDL')?.key).toBe('ldl')
    expect(matchMarker('S-Cholesterol celkový')?.key).toBe('chol_total')
    expect(matchMarker('Gama-GT')?.key).toBe('ggt')
  })
  it('a value without a unit is sent to review when the marker has several common units', () => {
    const r = normalizeRow({ name: 'Glukóza', value: 95, unit: '' })
    expect(r.needsReview).toBe(true)
    expect(r.flag).toBeNull()
  })
  it('a one-sided lab range is not completed with the generic range', () => {
    expect(flagFor(matchMarker('HDL cholesterol'), 3.5, 1.0, null)).toBe('normal')
  })
})

describe('pasted lab text: real-world number and unit formats', () => {
  const one = (line: string) => parseLabText(line)[0]
  it('reads thousands split by a space ("1 250"), never as 1', () => {
    expect(one('Ferritin 1 250 ug/l 30 - 400')).toMatchObject({ value: 1250, ref_high: 400, flag: 'high' })
  })
  it('does not glue a value to the start of its range ("250 150 - 400")', () => {
    expect(one('Trombocyty 250 150 - 400')).toMatchObject({ value: 250, ref_low: 150, ref_high: 400 })
  })
  it('understands 10^9/l units and keeps the lab range after them', () => {
    expect(one('Leukocyty 11,8 10^9/l 4,0 - 10,0')).toMatchObject({
      value: 11.8,
      unit: '10⁹/L',
      ref_low: 4,
      ref_high: 10,
      flag: 'high',
    })
    expect(one('Trombocyty 250 10*9/l (150 - 400)')).toMatchObject({ unit: '10⁹/L', flag: 'normal' })
  })
  it('takes the unit from after the range when a flag stands where the unit goes', () => {
    expect(one('S-Glukóza 5,9 H 3,9 - 5,6 mmol/l')).toMatchObject({
      value: 5.9,
      unit: 'mmol/L',
      ref_low: 3.9,
      ref_high: 5.6,
      flag: 'high',
      needsReview: false,
    })
    expect(one('Glukóza 5,2 3,9 - 5,6 mmol/l')).toMatchObject({ unit: 'mmol/L', flag: 'normal' })
    // a flag after the range never replaces a real unit
    expect(one('S-Glukóza 5,9 mmol/l 3,9 - 5,6 H')).toMatchObject({ unit: 'mmol/L', flag: 'high' })
  })
  it('handles a colon after the name, tabs and an en dash in the range', () => {
    expect(one('Glukóza: 5,2 mmol/l (3,9–5,6)')).toMatchObject({ value: 5.2, ref_low: 3.9, ref_high: 5.6 })
    expect(one('TSH\t2,35\tmIU/l\t0,27 - 4,20')).toMatchObject({ value: 2.35, ref_high: 4.2, flag: 'normal' })
  })
})

describe('unit spellings Czech labs use (results read by AI or pasted)', () => {
  it('counts: x10^9/l, 10*9/l, 10^9/l and 10⁹/L are one unit', () => {
    for (const unit of ['x10^9/l', '10*9/l', '10^9/l', '10⁹/L', '×10^9/L'])
      expect(normalizeRow({ name: 'Leukocyty', value: 6.5, unit }), unit).toMatchObject({
        unit: '10⁹/L',
        needsReview: false,
        flag: 'normal',
      })
  })
  it('haematocrit in l/l (the usual Czech unit) is the same ratio as in %', () => {
    expect(normalizeRow({ name: 'Hematokrit', value: 0.42, unit: 'l/l' })).toMatchObject({
      value: 0.42,
      needsReview: false,
    })
    expect(normalizeRow({ name: 'Hematokrit', value: 42, unit: '%' }).value).toBeCloseTo(0.42)
  })
})

describe('red cell indices', () => {
  it('are recognised with their usual Czech units and the lab range on the report', () => {
    const rows = parseLabText(`
Erytrocyty 4,52 10^12/l 4,00 - 5,80
MCV 92,1 fl 82,0 - 98,0
MCH 30,4 pg 28,0 - 34,0
MCHC 330 g/l 320 - 360
`)
    const by = Object.fromEntries(rows.map((r) => [r.marker, r]))
    expect(by.rbc).toMatchObject({ value: 4.52, unit: '10¹²/L', flag: 'normal', needsReview: false })
    expect(by.mcv).toMatchObject({ value: 92.1, unit: 'fL', ref_low: 82, flag: 'normal' })
    expect(by.mch).toMatchObject({ value: 30.4, unit: 'pg', flag: 'normal' })
    expect(by.mchc).toMatchObject({ value: 330, unit: 'g/L', flag: 'normal' })
  })
  it('MCHC is never taken for MCH, and g/dl converts to g/L', () => {
    expect(matchMarker('MCHC')?.key).toBe('mchc')
    expect(normalizeRow({ name: 'MCHC', value: 33, unit: 'g/dl' })).toMatchObject({ value: 330, unit: 'g/L' })
  })
  it('a low MCV is flagged (generic range when the report has none)', () => {
    expect(normalizeRow({ name: 'MCV', value: 72, unit: 'fL' }).flag).toBe('low')
  })
})
