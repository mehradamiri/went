import { type Calendar, type Weekday, leadingBlanks } from './calendar'
import { type DayKey, formatDayShort } from './date'
import { formatMoney } from './currency'

/** One entry per pack, cycled by `hue`, straight from the design. */
export const HUES = [
  { color: '#2f8f5b', shadow: '#247147', soft: '#d8eee1' },
  { color: '#e8a020', shadow: '#bd7f0f', soft: '#fbeccd' },
  { color: '#8b5cd6', shadow: '#6c44ad', soft: '#e8ddf8' },
] as const

/**
 * Shape the UI needs, decoupled from Prisma's model types. Dates are already
 * day keys and money is already a number, so this crosses the server/client
 * boundary as plain JSON and the client never re-derives a calendar day from a
 * timestamp in its own timezone.
 */
export type PackRecord = {
  id: string
  name: string
  teacher: string
  total: number
  price: number
  prior: number
  hue: number
  expiresAt: DayKey | null
  paidOn: DayKey | null
  days: DayKey[]
}

/** Everything display-side needs to know about the viewer's preferences. */
export type ViewContext = {
  today: DayKey
  /** Month key in `cal`'s reckoning — Gregorian `YYYY-MM` or Jalali `jYYYY-MM`. */
  month: string
  cal: Calendar
  currency: string
  /** 0 = Sunday .. 6 = Saturday. */
  weekStart: Weekday
}

export type PackView = ReturnType<typeof buildPackView>

export function buildPackView(pack: PackRecord, ctx: ViewContext) {
  const { cal, currency } = ctx
  const h = HUES[pack.hue % HUES.length]
  const days = [...pack.days].sort()
  const used = Math.min(pack.prior + days.length, pack.total)
  const left = pack.total - used
  const per = pack.total > 0 ? pack.price / pack.total : 0
  const pct = pack.total > 0 ? Math.round((used / pack.total) * 100) : 0

  // "This month" means the viewer's month — in Jalali, Mordad, not August.
  const monthDays = days.filter((d) => cal.monthKeyOf(d) === ctx.month)
  const m = (n: number) => formatMoney(n, currency)

  return {
    id: pack.id,
    name: pack.name,
    teacher: pack.teacher,
    total: pack.total,
    prior: pack.prior,
    color: h.color,
    shadow: h.shadow,
    soft: h.soft,
    used,
    left,
    days,
    loggedToday: days.includes(ctx.today),
    isDone: left <= 0,
    // Two hard stops so the arc never renders a sliver of the wrong colour.
    ring: `conic-gradient(${h.color} 0% ${pct}%, ${h.soft} ${pct}% 100%)`,
    expiry: pack.expiresAt ? `ends ${cal.formatDay(pack.expiresAt)}` : 'no end date',
    paidOn: pack.paidOn ? `Paid ${cal.formatDay(pack.paidOn)}` : 'Paid',
    price: m(pack.price),
    per: m(per),
    perRaw: per,
    usedMoney: m(used * per),
    leftMoney: m(left * per),
    monthCount: monthDays.length,
    monthSpend: m(monthDays.length * per),
    /** One tick per session in the pack; filled ones are burned. */
    ticks: Array.from({ length: pack.total }, (_, k) => k < used),
  }
}

export function buildSummary(packs: PackView[], ctx: ViewContext) {
  const monthSessions = packs.reduce((a, p) => a + p.monthCount, 0)
  const monthSpend = packs.reduce((a, p) => a + p.monthCount * p.perRaw, 0)

  // "Weeks you actually showed up" — distinct calendar weeks of the month
  // touched by any session, so three classes in one week still count as one.
  const { cal, month } = ctx
  // Which calendar week a day falls in depends on where the week starts, so a
  // Saturday-start viewer can legitimately see a different streak count.
  const offset = leadingBlanks(cal, month, ctx.weekStart)
  const weeks = new Set<number>()

  for (const p of packs) {
    for (const d of p.days) {
      if (cal.monthKeyOf(d) !== month) continue
      weeks.add(Math.floor((cal.dayOfMonth(d) - 1 + offset) / 7))
    }
  }

  return {
    monthSessions,
    monthSpend: formatMoney(monthSpend, ctx.currency),
    streak: weeks.size,
    activeCount: packs.filter((p) => p.left > 0).length,
  }
}

export type CalendarCell = {
  key: string
  day: number | null
  dots: string[]
  isToday: boolean
  isFuture: boolean
}

export function buildCalendar(packs: PackView[], ctx: ViewContext): CalendarCell[] {
  const { cal, month, today } = ctx
  const cells: CalendarCell[] = []

  for (let i = 0; i < leadingBlanks(cal, month, ctx.weekStart); i++) {
    cells.push({ key: `pad-${i}`, day: null, dots: [], isToday: false, isFuture: false })
  }

  for (let d = 1; d <= cal.daysInMonth(month); d++) {
    const key = cal.dayKeyAt(month, d)
    cells.push({
      key,
      day: d,
      dots: packs.filter((p) => p.days.includes(key)).map((p) => p.color),
      isToday: key === today,
      isFuture: key > today,
    })
  }

  return cells
}

export { formatDayShort }
