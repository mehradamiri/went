import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  isLeapJalali,
  jalaliMonthLength,
  toGregorian,
  toJalali,
} from './jalali'

/**
 * These anchors are the reason this file exists: the conversion is easy to
 * transcribe subtly wrong (floor vs. truncate, `jy` vs. `gy`, which year's leap
 * flag applies), and every one of those mistakes still produces plausible
 * looking dates.
 */
const ANCHORS: [string, number[], number[]][] = [
  ['Nowruz 1403', [2024, 3, 20], [1403, 1, 1]],
  ['Nowruz 1404', [2025, 3, 21], [1404, 1, 1]],
  ['Nowruz 1405', [2026, 3, 21], [1405, 1, 1]],
  ['22 Bahman 1357', [1979, 2, 11], [1357, 11, 22]],
  ['Y2K', [2000, 1, 1], [1378, 10, 11]],
  ['start of 20th century', [1900, 1, 1], [1278, 10, 11]],
]

for (const [name, [gy, gm, gd], [jy, jm, jd]] of ANCHORS) {
  test(`${name}: Gregorian ${gy}-${gm}-${gd} <-> Jalali ${jy}/${jm}/${jd}`, () => {
    assert.deepEqual(toJalali(gy, gm, gd), { y: jy, m: jm, d: jd })
    assert.deepEqual(toGregorian(jy, jm, jd), { y: gy, m: gm, d: gd })
  })
}

test('every day from 1390 to 1420 round-trips', () => {
  for (let y = 1390; y <= 1420; y++) {
    for (let m = 1; m <= 12; m++) {
      for (let d = 1; d <= jalaliMonthLength(y, m); d++) {
        const g = toGregorian(y, m, d)
        assert.deepEqual(
          toJalali(g.y, g.m, g.d),
          { y, m, d },
          `${y}/${m}/${d} did not survive the round trip`,
        )
      }
    }
  }
})

test('month lengths follow the 31/30/29 pattern', () => {
  for (let m = 1; m <= 6; m++) assert.equal(jalaliMonthLength(1404, m), 31)
  for (let m = 7; m <= 11; m++) assert.equal(jalaliMonthLength(1404, m), 30)
  assert.equal(jalaliMonthLength(1403, 12), 30, '1403 is a leap year')
  assert.equal(jalaliMonthLength(1404, 12), 29, '1404 is not')
})

test('leap years are exactly the 366-day years', () => {
  const dayMs = 86_400_000
  for (let y = 1380; y <= 1420; y++) {
    const start = toGregorian(y, 1, 1)
    const next = toGregorian(y + 1, 1, 1)
    const length =
      (Date.UTC(next.y, next.m - 1, next.d) - Date.UTC(start.y, start.m - 1, start.d)) / dayMs

    assert.equal(
      length,
      isLeapJalali(y) ? 366 : 365,
      `year ${y} spans ${length} days but isLeapJalali says ${isLeapJalali(y)}`,
    )
  }

  // Spot-check against the well-known recent leap years.
  assert.deepEqual(
    Array.from({ length: 20 }, (_, i) => 1395 + i).filter(isLeapJalali),
    [1395, 1399, 1403, 1408, 1412],
  )
})
