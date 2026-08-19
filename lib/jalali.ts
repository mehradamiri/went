/**
 * Jalali (Solar Hijri) ↔ Gregorian conversion.
 *
 * Implemented in full rather than pulled from a package: the deployed bundle is
 * cross-compiled from macOS to Linux, so every avoidable dependency is one less
 * thing that can fail to load at boot. The algorithm is the standard
 * julian-day-number round trip, exact for the 1178–1633 Jalali range that
 * covers any date this app will ever hold.
 */

export type Ymd = { y: number; m: number; d: number }

/**
 * Integer division truncating toward zero — deliberately not a floor. The
 * julian-day formulas below feed it negative intermediates (e.g. `(gm - 8) / 6`
 * for any month before August), where rounding down instead of toward zero
 * throws the whole conversion off by months.
 */
const div = (a: number, b: number) => Math.trunc(a / b)

const BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192,
  2262, 2324, 2394, 2456, 3178,
]

/** Leap-year count and cycle position for a Jalali year. */
function jalCal(jy: number) {
  const gy = jy + 621
  let leapJ = -14
  let jp = BREAKS[0]

  if (jy < jp || jy >= BREAKS[BREAKS.length - 1]) {
    throw new RangeError(`Jalali year ${jy} is out of range`)
  }

  let jump = 0
  for (let i = 1; i < BREAKS.length; i++) {
    const jm = BREAKS[i]
    jump = jm - jp
    if (jy < jm) break
    leapJ += div(jump, 33) * 8 + div(jump % 33, 4)
    jp = jm
  }

  let n = jy - jp
  leapJ += div(n, 33) * 8 + div((n % 33) + 3, 4)
  if (jump % 33 === 4 && jump - n === 4) leapJ += 1

  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150
  const march = 20 + leapJ - leapG

  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33
  let leap = (((n + 1) % 33) - 1) % 4
  if (leap === -1) leap = 4

  return { leap, gy, march }
}

export function isLeapJalali(jy: number) {
  return jalCal(jy).leap === 0
}

/** Days in a Jalali month: 31 for months 1–6, 30 for 7–11, 29/30 for Esfand. */
export function jalaliMonthLength(jy: number, jm: number) {
  if (jm <= 6) return 31
  if (jm <= 11) return 30
  return isLeapJalali(jy) ? 30 : 29
}

function g2d(gy: number, gm: number, gd: number) {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * ((gm + 9) % 12) + 2, 5) +
    gd -
    34840408
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752
  return d
}

function d2g(jdn: number): Ymd {
  let j = 4 * jdn + 139361631
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908
  const i = div(j % 1461, 4) * 5 + 308
  const gd = div(i % 153, 5) + 1
  const gm = ((div(i, 153) % 12) + 1) as number
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6)
  return { y: gy, m: gm, d: gd }
}

export function toJalali(gy: number, gm: number, gd: number): Ymd {
  const jdn = g2d(gy, gm, gd)
  let jy = d2g(jdn).y - 621
  const r = jalCal(jy)
  const jdn1f = g2d(r.gy, 3, r.march)

  let k = jdn - jdn1f
  if (k >= 0) {
    if (k <= 185) return { y: jy, m: 1 + div(k, 31), d: (k % 31) + 1 }
    k -= 186
  } else {
    jy -= 1
    k += 179
    // `r` is still the original year's cycle data — recomputing it for the
    // decremented year here shifts every date in Dey/Bahman/Esfand.
    if (r.leap === 1) k += 1
  }

  return { y: jy, m: 7 + div(k, 30), d: (k % 30) + 1 }
}

export function toGregorian(jy: number, jm: number, jd: number): Ymd {
  const r = jalCal(jy)
  const offset = jm <= 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186
  return d2g(g2d(r.gy, 3, r.march) + offset + jd - 1)
}

/** Farvardin … Esfand. */
export const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
]

/**
 * Persian weekday initials indexed by absolute weekday, 0 = Sunday .. 6 =
 * Saturday, so they line up with `Date#getUTCDay()`. Which one leads the
 * header row is a display choice made elsewhere.
 *
 * یکشنبه، دوشنبه، سه‌شنبه، چهارشنبه، پنجشنبه، جمعه، شنبه
 */
export const JALALI_WEEKDAYS = ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش']
