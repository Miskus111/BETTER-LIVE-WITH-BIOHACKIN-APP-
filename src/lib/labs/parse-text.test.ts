import { describe, expect, it } from 'vitest'
import { parseLabText } from './parse-text'

describe('Czech printouts with a specimen prefix (S_ serum, B_ blood)', () => {
  const printout = [
    'S_Glukóza  5,8  mmol/l  (3,9-5,6)  H',
    'B-HbA1c 42 mmol/mol 20 - 42',
    'S_TSH 2,35 mIU/l 0,27 - 4,20',
    'B_Hemoglobin 145 g/l 135-175',
    'B_Leukocyty 6,2 10^9/l 4,0 - 10,0',
    'S_25-OH vitamin D 48 nmol/l 75 - 250 L',
    'S_HDL cholesterol 1,4 mmol/l >1,0',
    'S_LDL cholesterol 3,9 mmol/l < 3,0',
    'S_Feritin 35 µg/l 30-400',
    'S_Kreatinin 88 µmol/l 64 - 104',
    'S_ALT 0,45 µkat/l 0,10 - 0,78',
    'S-Fe 18 µmol/l 10 - 30',
  ].join('\n')
  const rows = parseLabText(printout)
  const by = Object.fromEntries(rows.map((r) => [r.marker, r]))

  it('reads every line (the prefix used to hide TSH, hemoglobin, HbA1c and more)', () => {
    expect(rows.map((r) => r.marker).sort()).toEqual(
      [
        'alt',
        'creatinine',
        'ferritin',
        'glucose',
        'hba1c',
        'hdl',
        'hemoglobin',
        'iron',
        'ldl',
        'tsh',
        'vitd',
        'wbc',
      ].sort(),
    )
  })
  it('never takes ferritin for iron ("S_Feritin" once matched the iron alias "sfe")', () => {
    expect(by.ferritin.value).toBe(35)
    expect(by.iron.value).toBe(18)
  })
  it('keeps flags and ranges', () => {
    expect(by.glucose.flag).toBe('high')
    expect(by.vitd.flag).toBe('low')
    expect(by.ldl.ref_high).toBe(3)
  })
  it('reads a range written as "(ref. a–b)"', () => {
    expect(parseLabText('Glykémie nalačno: 5,1 mmol/l (ref. 3,9–5,6)')[0]).toMatchObject({
      marker: 'glucose',
      ref_low: 3.9,
      ref_high: 5.6,
    })
  })
})

describe('urine results are not taken for blood markers', () => {
  it('skips U_ lines and "v moči", keeps uric acid', () => {
    const rows = parseLabText(
      [
        'U_Glukóza 0 mmol/l 0 - 0,8',
        'U-Erytrocyty 5 /µl 0 - 10',
        'Glukóza v moči 0 mmol/l',
        'S_Kyselina močová 350 µmol/l 200 - 420',
      ].join('\n'),
    )
    expect(rows.map((r) => r.marker)).toEqual(['uric_acid'])
    // names as an AI may write them from a PDF
    expect(parseLabText('Glucose, urine 0 mmol/l\nUrine protein 0,1 g/l')).toEqual([])
  })
})
