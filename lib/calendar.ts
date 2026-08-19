import { type DayKey, fromDayKey, toDayKey } from './date'
import {
  JALALI_MONTHS,
  JALALI_WEEKDAYS,
  jalaliMonthLength,
  toGregorian,
  toJalali,
} from './jalali'

export type CalendarId = 'gregorian' | 'jalali'

/**
 * Days are always *stored* as Gregorian ISO keys — a calendar is a way of
 * displaying and grouping them, never a storage format. Everything below
 * converts at the presentation edge so switching calendars can never rewrite
 * a single row.
 */
export type Calendar = {
  id: CalendarId
  /**
   * Weekday initials indexed by absolute weekday, 0 = Sunday .. 6 = Saturday.
   * Rotating this for a given week-start is `weekdayLabels`'s job, so the
   * calendar itself never has to know where the user's week begins.
   */
  weekdayNames: string[]
  /** Which weekday this calendar conventionally starts its weeks on. */
  defaultWeekStart: Weekday
  /** Opaque key for the month a day falls in, in this calendar's reckoning. */
  monthKeyOf(day: DayKey): string
  monthLabel(monthKey: string, opts?: { year?: boolean }): string
  daysInMonth(monthKey: string): number
  /** Absolute weekday (0 = Sunday) that the 1st of the month lands on. */
  firstWeekday(monthKey: string): number
  /** Gregorian day key for the nth day of a month in this calendar. */
  dayKeyAt(monthKey: string, dayOfMonth: number): DayKey
  /** Position of a day within its own month, in this calendar. */
  dayOfMonth(day: DayKey): number
  formatDay(day: DayKey): string
}

const GREGORIAN_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const gregorian: Calendar = {
  id: 'gregorian',
  weekdayNames: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
  defaultWeekStart: 0,

  monthKeyOf: (day) => day.slice(0, 7),

  monthLabel(monthKey, opts) {
    const [y, m] = monthKey.split('-').map(Number)
    return GREGORIAN_MONTHS[m - 1] + (opts?.year ? ` ${y}` : '')
  },

  daysInMonth(monthKey) {
    const [y, m] = monthKey.split('-').map(Number)
    return new Date(Date.UTC(y, m, 0)).getUTCDate()
  },

  firstWeekday(monthKey) {
    const [y, m] = monthKey.split('-').map(Number)
    return new Date(Date.UTC(y, m - 1, 1)).getUTCDay()
  },

  dayKeyAt: (monthKey, d) => `${monthKey}-${String(d).padStart(2, '0')}`,

  dayOfMonth: (day) => Number(day.slice(8, 10)),

  formatDay(day) {
    return fromDayKey(day).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    })
  },
}

/** Jalali month keys are `jYYYY-MM` so they can never be mistaken for ISO. */
const jalali: Calendar = {
  id: 'jalali',
  weekdayNames: JALALI_WEEKDAYS,
  // Jalali weeks conventionally begin on Saturday (شنبه).
  defaultWeekStart: 6,

  monthKeyOf(day) {
    const [y, m, d] = day.split('-').map(Number)
    const j = toJalali(y, m, d)
    return `j${j.y}-${String(j.m).padStart(2, '0')}`
  },

  monthLabel(monthKey, opts) {
    const { y, m } = parseJalaliKey(monthKey)
    return JALALI_MONTHS[m - 1] + (opts?.year ? ` ${y}` : '')
  },

  daysInMonth(monthKey) {
    const { y, m } = parseJalaliKey(monthKey)
    return jalaliMonthLength(y, m)
  },

  firstWeekday(monthKey) {
    const { y, m } = parseJalaliKey(monthKey)
    const g = toGregorian(y, m, 1)
    return new Date(Date.UTC(g.y, g.m - 1, g.d)).getUTCDay()
  },

  dayKeyAt(monthKey, d) {
    const { y, m } = parseJalaliKey(monthKey)
    const g = toGregorian(y, m, d)
    return toDayKey(new Date(Date.UTC(g.y, g.m - 1, g.d)))
  },

  dayOfMonth(day) {
    const [y, m, d] = day.split('-').map(Number)
    return toJalali(y, m, d).d
  },

  formatDay(day) {
    const [y, m, d] = day.split('-').map(Number)
    const j = toJalali(y, m, d)
    return `${j.d} ${JALALI_MONTHS[j.m - 1]}`
  },
}

function parseJalaliKey(monthKey: string) {
  const [y, m] = monthKey.slice(1).split('-').map(Number)
  return { y, m }
}

export const CALENDARS: Record<CalendarId, Calendar> = { gregorian, jalali }

export function getCalendar(id: string | null | undefined): Calendar {
  return CALENDARS[(id as CalendarId) ?? 'gregorian'] ?? gregorian
}

/** 0 = Sunday .. 6 = Saturday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export const WEEK_START_CHOICES: { value: Weekday; label: string; hint: string }[] = [
  { value: 6, label: 'شنبه · Saturday', hint: 'The Iranian working week' },
  { value: 0, label: 'Sunday', hint: 'Common in the US' },
  { value: 1, label: 'Monday', hint: 'ISO 8601 and most of Europe' },
]

/**
 * The week-start the viewer actually gets: their explicit choice when they
 * have one, otherwise whatever the calendar conventionally uses.
 */
export function resolveWeekStart(
  cal: Calendar,
  stored: number | null | undefined,
): Weekday {
  if (stored === null || stored === undefined) return cal.defaultWeekStart
  return (stored >= 0 && stored <= 6 ? stored : cal.defaultWeekStart) as Weekday
}

/** Weekday initials rotated so the viewer's chosen start day comes first. */
export function weekdayLabels(cal: Calendar, weekStart: Weekday) {
  return Array.from({ length: 7 }, (_, i) => cal.weekdayNames[(weekStart + i) % 7])
}

/** How many blank cells precede the 1st, given where the week starts. */
export function leadingBlanks(cal: Calendar, monthKey: string, weekStart: Weekday) {
  return (cal.firstWeekday(monthKey) - weekStart + 7) % 7
}
