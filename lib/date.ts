/**
 * Sessions are calendar days, not instants. Storing them as `@db.Date` means
 * Prisma hands back a Date pinned to UTC midnight — so every read and write
 * here goes through UTC accessors. Using local accessors anywhere in this file
 * would shift a session by a day for anyone west of Greenwich.
 */

/** `YYYY-MM-DD` — the canonical form a day takes everywhere above the DB. */
export type DayKey = string

export function toDayKey(date: Date): DayKey {
  return date.toISOString().slice(0, 10)
}

/** UTC-midnight Date for a day key, which is what `@db.Date` columns want. */
export function fromDayKey(key: DayKey): Date {
  return new Date(`${key}T00:00:00.000Z`)
}

/** Today in the viewer's timezone, expressed as a day key. */
export function todayKey(now: Date = new Date()): DayKey {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
}

export type MonthKey = string // `YYYY-MM`

export function monthOf(day: DayKey): MonthKey {
  return day.slice(0, 7)
}

export function formatDayShort(day: DayKey) {
  return fromDayKey(day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

export function monthBounds(month: MonthKey): { start: Date; end: Date } {
  const [y, m] = month.split('-').map(Number)
  return {
    start: new Date(Date.UTC(y, m - 1, 1)),
    // Exclusive upper bound; month 12 rolls into the next year automatically.
    end: new Date(Date.UTC(y, m, 1)),
  }
}

export function daysInMonth(month: MonthKey): number {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

/** 0 = Sunday, matching the S-M-T-W-T-F-S header in the calendar. */
export function firstWeekdayOfMonth(month: MonthKey): number {
  const { start } = monthBounds(month)
  return start.getUTCDay()
}

export function formatMonth(month: MonthKey, opts: { year?: boolean } = {}) {
  const { start } = monthBounds(month)
  return start.toLocaleDateString('en-US', {
    month: 'long',
    ...(opts.year ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  })
}

export function formatDay(key: DayKey) {
  return fromDayKey(key).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}
