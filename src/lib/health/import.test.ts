import { describe, expect, it } from 'vitest'
import { csvToObjects, nightBefore, parseHealthPayload, readNumber } from './import'

const TODAY = '2026-12-01'

describe('readNumber', () => {
  it('reads Czech and English decimals and grouped thousands', () => {
    expect(readNumber('7,5')).toBe(7.5)
    expect(readNumber('8 123')).toBe(8123)
    expect(readNumber(81.2)).toBe(81.2)
    expect(readNumber('')).toBeUndefined()
    expect(readNumber('abc')).toBeUndefined()
    expect(readNumber(NaN)).toBeUndefined()
  })
  it('reads values with a unit and hours:minutes, as Shortcuts write them', () => {
    expect(readNumber('81,2 kg')).toBe(81.2)
    expect(readNumber('8 123 kroků')).toBe(8123)
    expect(readNumber('8\u00a0123 steps')).toBe(8123)
    expect(readNumber('58 bpm')).toBe(58)
    expect(readNumber('1800ml')).toBe(1800)
    expect(readNumber('7:30')).toBe(7.5)
    expect(readNumber('kg 81')).toBeUndefined()
    expect(readNumber('1,2,3')).toBeUndefined()
  })
})

describe('parseHealthPayload', () => {
  it('takes one day without a date as today, with aliases and sleep in hours', () => {
    const r = parseHealthPayload(
      { steps: '8123.0', weight: '81,24', sleep: '7,5', restingHeartRate: 58, hrv: '', water: 1800 },
      TODAY,
    )
    expect(r).toEqual({
      ok: true,
      skipped: 0,
      days: [{ date: TODAY, steps: 8123, weight_kg: 81.2, sleep_min: 450, resting_hr: 58, water_ml: 1800 }],
    })
  })
  it('takes a list of days, drops out-of-range values and skips future, ancient and empty days', () => {
    const r = parseHealthPayload(
      {
        entries: [
          { date: '2026-11-30', steps: 5000, resting_hr: 400 },
          { date: '2026-12-02', steps: 1 },
          { date: '2024-01-01', steps: 1 },
          { date: '2026-11-29' },
          { date: 'yesterday', steps: 1 },
          'junk',
        ],
      },
      TODAY,
    )
    expect(r).toEqual({ ok: true, skipped: 5, days: [{ date: '2026-11-30', steps: 5000 }] })
  })
  it('merges the same date and sorts by date', () => {
    const r = parseHealthPayload(
      [
        { date: '2026-11-30', steps: 1000 },
        { date: '2026-11-29T22:00:00Z', weight_kg: 80 },
        { date: '2026-11-30', water_ml: 500 },
      ],
      TODAY,
    )
    expect(r.ok && r.days).toEqual([
      { date: '2026-11-29', weight_kg: 80 },
      { date: '2026-11-30', steps: 1000, water_ml: 500 },
    ])
  })
  it('refuses something that is not data, and too many days', () => {
    expect(parseHealthPayload('hello', TODAY).ok).toBe(false)
    expect(
      parseHealthPayload(
        Array.from({ length: 63 }, () => ({ steps: 1 })),
        TODAY,
      ).ok,
    ).toBe(false)
  })
})

describe('nightBefore', () => {
  it('is the calendar day before, across a month end', () => {
    expect(nightBefore('2026-12-01')).toBe('2026-11-30')
  })
})

describe('csvToObjects', () => {
  it('reads a semicolon file with decimal commas and a BOM', () => {
    const rows = csvToObjects('﻿Date;Steps;Weight\r\n2026-11-30;8 123;81,2\r\n\r\n')
    expect(rows).toEqual([{ date: '2026-11-30', steps: '8 123', weight: '81,2' }])
    expect(parseHealthPayload(rows, TODAY)).toMatchObject({
      ok: true,
      days: [{ date: '2026-11-30', steps: 8123, weight_kg: 81.2 }],
    })
  })
  it('reads a comma file with quotes, and nothing without data rows', () => {
    expect(csvToObjects('date,"sleep hours"\n2026-11-30,"7.5"')).toEqual([
      { date: '2026-11-30', sleep_hours: '7.5' },
    ])
    expect(csvToObjects('date,steps')).toEqual([])
  })
})

describe('Google Fit daily CSV (Takeout)', () => {
  it('reads the date, step count and average weight columns', () => {
    const csv =
      'Date,Move Minutes count,Calories (kcal),Distance (m),Heart Points,Average heart rate (bpm),Step count,Average weight (kg)\n' +
      '2026-11-29,45,2100.5,5200.3,20,72.1,7350,81.25\n' +
      '2026-11-30,30,1900,3100,10,70,4100,\n'
    expect(parseHealthPayload(csvToObjects(csv), TODAY)).toMatchObject({
      ok: true,
      days: [
        { date: '2026-11-29', steps: 7350, weight_kg: 81.3 },
        { date: '2026-11-30', steps: 4100 },
      ],
    })
  })
})
