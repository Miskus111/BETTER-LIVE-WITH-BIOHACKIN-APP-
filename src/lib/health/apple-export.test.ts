import { describe, expect, it } from 'vitest'
import { deflateRawSync } from 'node:zlib'
import { appleExportText, summarizeAppleExport, zipEntries } from './apple-export'

const rec = (type: string, start: string, end: string, value: string, extra = '', source = 'iPhone') =>
  `<Record type="${type}" sourceName="${source}" unit="${extra}" creationDate="${end}" startDate="${start}" endDate="${end}" value="${value}">\n  <MetadataEntry key="x" value="y"/>\n </Record>`

const XML = `<?xml version="1.0" encoding="UTF-8"?>
<HealthData locale="cs_CZ">
 <Me HKCharacteristicTypeIdentifierBiologicalSex="HKBiologicalSexMale"/>
 ${rec('HKQuantityTypeIdentifierStepCount', '2026-11-30 08:00:00 +0100', '2026-11-30 08:30:00 +0100', '3000', 'count')}
 ${rec('HKQuantityTypeIdentifierStepCount', '2026-11-30 17:00:00 +0100', '2026-11-30 17:30:00 +0100', '2500', 'count')}
 ${rec('HKQuantityTypeIdentifierStepCount', '2026-11-30 08:00:00 +0100', '2026-11-30 09:00:00 +0100', '5000', 'count', 'Apple Watch')}
 ${rec('HKQuantityTypeIdentifierBodyMass', '2026-11-30 07:00:00 +0100', '2026-11-30 07:00:00 +0100', '82.4', 'kg')}
 ${rec('HKQuantityTypeIdentifierBodyMass', '2026-11-30 21:00:00 +0100', '2026-11-30 21:00:00 +0100', '180', 'lb')}
 ${rec('HKQuantityTypeIdentifierRestingHeartRate', '2026-11-30 10:00:00 +0100', '2026-11-30 10:00:00 +0100', '56', 'count/min')}
 ${rec('HKQuantityTypeIdentifierRestingHeartRate', '2026-11-30 20:00:00 +0100', '2026-11-30 20:00:00 +0100', '60', 'count/min')}
 ${rec('HKQuantityTypeIdentifierHeartRateVariabilitySDNN', '2026-11-30 03:00:00 +0100', '2026-11-30 03:01:00 +0100', '44.6', 'ms')}
 ${rec('HKQuantityTypeIdentifierDietaryWater', '2026-11-30 12:00:00 +0100', '2026-11-30 12:00:00 +0100', '0.5', 'L')}
 ${rec('HKQuantityTypeIdentifierDietaryWater', '2026-11-30 15:00:00 +0100', '2026-11-30 15:00:00 +0100', '750', 'mL')}
 ${rec('HKCategoryTypeIdentifierSleepAnalysis', '2026-11-30 23:00:00 +0100', '2026-12-01 03:00:00 +0100', 'HKCategoryValueSleepAnalysisAsleepCore', '')}
 ${rec('HKCategoryTypeIdentifierSleepAnalysis', '2026-12-01 03:00:00 +0100', '2026-12-01 03:30:00 +0100', 'HKCategoryValueSleepAnalysisAwake', '')}
 ${rec('HKCategoryTypeIdentifierSleepAnalysis', '2026-12-01 03:30:00 +0100', '2026-12-01 06:30:00 +0100', 'HKCategoryValueSleepAnalysisAsleepREM', '')}
 ${rec('HKCategoryTypeIdentifierSleepAnalysis', '2026-11-30 23:00:00 +0100', '2026-12-01 06:00:00 +0100', 'HKCategoryValueSleepAnalysisInBed', '')}
 ${rec('HKQuantityTypeIdentifierStepCount', '2025-01-01 08:00:00 +0100', '2025-01-01 09:00:00 +0100', '9999', 'count')}
 ${rec('HKQuantityTypeIdentifierHeartRate', '2026-11-30 08:00:00 +0100', '2026-11-30 08:00:00 +0100', '120', 'count/min')}
</HealthData>`

/** The text in chunks of `n` characters, so tags are cut at chunk ends. */
async function* chunks(text: string, n: number) {
  for (let i = 0; i < text.length; i += n) yield text.slice(i, i + n)
}

const EXPECTED = [
  // 5500 from the iPhone vs 5000 from the Watch: the larger source; the 180 lb weigh-in was the day's last
  { date: '2026-11-30', steps: 5500, water_ml: 1250, resting_hr: 58, hrv_ms: 45, weight_kg: 81.6 },
  // asleep 23:00–03:00 and 03:30–06:30 = 7 h (awake and in-bed time left out), counted for the morning
  { date: '2026-12-01', sleep_min: 420 },
]

describe('summarizeAppleExport', () => {
  it('sums the last days per kind, whatever the chunk size', async () => {
    for (const n of [7, 64, 1000, 1e6]) {
      const r = await summarizeAppleExport(chunks(XML, n), '2026-12-01', 62)
      expect(r.days).toEqual(EXPECTED)
    }
  })
  it('leaves out days outside the window', async () => {
    const r = await summarizeAppleExport(chunks(XML, 100), '2026-11-30', 1)
    expect(r.days.map((d) => d.date)).toEqual(['2026-11-30'])
  })
})

/** A minimal zip with one deflated file, like the Health app's export.zip. */
function zip(name: string, content: string): Blob {
  const data = Buffer.from(content)
  const comp = deflateRawSync(data)
  const nameB = Buffer.from(name)
  const local = Buffer.alloc(30)
  local.writeUInt32LE(0x04034b50, 0)
  local.writeUInt16LE(8, 8)
  local.writeUInt32LE(comp.length, 18)
  local.writeUInt32LE(data.length, 22)
  local.writeUInt16LE(nameB.length, 26)
  const cen = Buffer.alloc(46)
  cen.writeUInt32LE(0x02014b50, 0)
  cen.writeUInt16LE(8, 10)
  cen.writeUInt32LE(comp.length, 20)
  cen.writeUInt32LE(data.length, 24)
  cen.writeUInt16LE(nameB.length, 28)
  cen.writeUInt32LE(0, 42)
  const dirStart = local.length + nameB.length + comp.length
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(1, 8)
  end.writeUInt16LE(1, 10)
  end.writeUInt32LE(cen.length + nameB.length, 12)
  end.writeUInt32LE(dirStart, 16)
  return new Blob([local, nameB, comp, cen, nameB, end])
}

describe('appleExportText', () => {
  it('finds export.xml inside the zip and inflates it', async () => {
    const z = zip('apple_health_export/export.xml', XML)
    expect((await zipEntries(z)).map((e) => e.name)).toEqual(['apple_health_export/export.xml'])
    const r = await summarizeAppleExport(await appleExportText(z), '2026-12-01')
    expect(r.days).toEqual(EXPECTED)
  })
  it('also takes export.xml on its own, and refuses a zip without it', async () => {
    const r = await summarizeAppleExport(await appleExportText(new Blob([XML])), '2026-12-01')
    expect(r.days).toEqual(EXPECTED)
    await expect(appleExportText(zip('photo.jpg', 'x'))).rejects.toThrow('no export.xml')
  })
})
