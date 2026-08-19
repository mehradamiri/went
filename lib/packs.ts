import {
  type DayKey,
  type MonthKey,
  daysInMonth,
  firstWeekdayOfMonth,
  formatDay,
  monthOf,
} from './date'

/** One entry per pack, cycled by `hue`, straight from the design. */
export const HUES = [
  { color: '#2f8f5b', shadow: '#247147', soft: '#d8eee1' },
  { color: '#e8a020', shadow: '#bd7f0f', soft: '#fbeccd' },
  { color: '#8b5cd6', shadow: '#6c44ad', soft: '#e8ddf8' },
] as const

export const CURRENCY = '$'

export function money(n: number, currency = CURRENCY) {
  return (
    currency +
    (Math.round(n * 100) / 100).toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })
  )
}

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

export type PackView = ReturnType<typeof buildPackView>

export function buildPackView(
  pack: PackRecord,
  ctx: { today: DayKey; month: MonthKey; currency?: string },
) {
  const h = HUES[pack.hue % HUES.length]
  const days = [...pack.days].sort()
  const used = Math.min(pack.prior + days.length, pack.total)
  const left = pack.total - used
  const per = pack.total > 0 ? pack.price / pack.total : 0
  const pct = pack.total > 0 ? Math.round((used / pack.total) * 100) : 0

  const monthDays = days.filter((d) => monthOf(d) === ctx.month)
  const cur = ctx.currency ?? CURRENCY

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
    expiry: pack.expiresAt ? `ends ${formatDay(pack.expiresAt)}` : 'no end date',
    paidOn: pack.paidOn ? `Paid ${formatDay(pack.paidOn)}` : 'Paid',
    price: money(pack.price, cur),
    per: money(per, cur),
    perRaw: per,
    usedMoney: money(used * per, cur),
    leftMoney: money(left * per, cur),
    monthCount: monthDays.length,
    monthSpend: money(monthDays.length * per, cur),
    /** One tick per session in the pack; filled ones are burned. */
    ticks: Array.from({ length: pack.total }, (_, k) => k < used),
  }
}

export function buildSummary(packs: PackView[], month: MonthKey, currency = CURRENCY) {
  const monthSessions = packs.reduce((a, p) => a + p.monthCount, 0)
  const monthSpend = packs.reduce((a, p) => a + p.monthCount * p.perRaw, 0)

  // "Weeks you actually showed up" — distinct calendar weeks of the month
  // touched by any session, so three classes in one week still count as one.
  const weeks = new Set<number>()
  const offset = firstWeekdayOfMonth(month)
  for (const p of packs) {
    for (const d of p.days) {
      if (monthOf(d) !== month) continue
      weeks.add(Math.floor((Number(d.slice(8, 10)) - 1 + offset) / 7))
    }
  }

  return {
    monthSessions,
    monthSpend: money(monthSpend, currency),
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

export function buildCalendar(
  packs: PackView[],
  month: MonthKey,
  today: DayKey,
): CalendarCell[] {
  const cells: CalendarCell[] = []
  const lead = firstWeekdayOfMonth(month)

  for (let i = 0; i < lead; i++) {
    cells.push({ key: `pad-${i}`, day: null, dots: [], isToday: false, isFuture: false })
  }

  for (let d = 1; d <= daysInMonth(month); d++) {
    const key = `${month}-${String(d).padStart(2, '0')}`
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

export const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
