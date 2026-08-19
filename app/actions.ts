'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { fromDayKey, todayKey } from '@/lib/date'
import { getCurrentUser } from '@/lib/auth'
import { CURRENCIES } from '@/lib/currency'
import { CALENDARS } from '@/lib/calendar'

export type ActionResult = { toast: string; undoable?: boolean }

/**
 * Every mutation resolves the caller first and scopes its query by `userId`.
 * A pack id alone is never enough to touch a row — otherwise a guessed id
 * would let any signed-in account edit someone else's packs.
 */
async function requireUser() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return user
}

/**
 * Burn one session from a pack, dated today.
 *
 * The `@@unique([packId, date])` constraint is what makes this safe: a
 * double-tap or two tabs racing each other both resolve to the same row, so
 * the second one reports "already marked" instead of spending twice.
 */
export async function logToday(packId: string): Promise<ActionResult> {
  const user = await requireUser()

  const pack = await prisma.pack.findFirst({
    where: { id: packId, userId: user.id },
    include: { _count: { select: { attendances: true } } },
  })
  if (!pack) return { toast: 'That pack is gone.' }

  const used = pack.prior + pack._count.attendances
  if (used >= pack.total) {
    return { toast: 'That pack is done — nothing left to mark.' }
  }

  const date = fromDayKey(todayKey())
  const existing = await prisma.attendance.findUnique({
    where: { packId_date: { packId, date } },
  })
  if (existing) {
    return { toast: `Already marked today for ${pack.name}.` }
  }

  await prisma.attendance.create({ data: { packId, date } })
  revalidatePath('/')

  const left = pack.total - used - 1
  return {
    toast: `Nice — ${left} ${pack.name} session${left === 1 ? '' : 's'} left.`,
    undoable: true,
  }
}

/** Reverse the most recent `logToday` for this pack. */
export async function undoToday(packId: string): Promise<ActionResult> {
  const user = await requireUser()

  const pack = await prisma.pack.findFirst({ where: { id: packId, userId: user.id } })
  if (!pack) return { toast: 'That pack is gone.' }

  const deleted = await prisma.attendance.deleteMany({
    where: { packId, date: fromDayKey(todayKey()) },
  })
  revalidatePath('/')

  return { toast: deleted.count ? 'Put it back.' : 'Nothing to undo.' }
}

/**
 * Set a pack's used count directly, from tapping a bubble in the detail grid.
 *
 * Growing the count backfills sessions on the most recent unused days so the
 * calendar stays plausible; shrinking it drops the newest sessions first, and
 * only eats into `prior` once every tracked session is gone.
 */
export async function setUsed(packId: string, next: number): Promise<ActionResult> {
  const user = await requireUser()

  const pack = await prisma.pack.findFirst({
    where: { id: packId, userId: user.id },
    include: { attendances: { orderBy: { date: 'desc' } } },
  })
  if (!pack) return { toast: 'That pack is gone.' }

  const target = Math.max(0, Math.min(next, pack.total))
  const current = pack.prior + pack.attendances.length
  if (target === current) return { toast: '' }

  if (target > current) {
    const taken = new Set(pack.attendances.map((s) => s.date.toISOString().slice(0, 10)))
    const rows: { packId: string; date: Date }[] = []
    const cursor = new Date(`${todayKey()}T00:00:00.000Z`)

    while (rows.length < target - current) {
      const key = cursor.toISOString().slice(0, 10)
      if (!taken.has(key)) rows.push({ packId, date: new Date(key) })
      cursor.setUTCDate(cursor.getUTCDate() - 1)
    }

    await prisma.attendance.createMany({ data: rows, skipDuplicates: true })
  } else {
    const drop = current - target
    const ids = pack.attendances.slice(0, drop).map((s) => s.id)

    await prisma.$transaction([
      prisma.attendance.deleteMany({ where: { id: { in: ids } } }),
      // Only reachable when the tap goes below `prior` itself.
      prisma.pack.update({
        where: { id: packId },
        data: { prior: Math.min(pack.prior, target) },
      }),
    ])
  }

  revalidatePath('/')
  return { toast: '' }
}

export async function createPack(formData: FormData): Promise<ActionResult> {
  const user = await requireUser()

  const name = String(formData.get('name') ?? '').trim()
  const teacher = String(formData.get('teacher') ?? '').trim()
  const total = Number(formData.get('total'))
  const price = Number(formData.get('price'))
  const expires = String(formData.get('expiresAt') ?? '')

  if (!name) return { toast: 'Give the pack a name.' }
  if (!Number.isInteger(total) || total < 1) return { toast: 'Sessions must be a whole number.' }
  if (!Number.isFinite(price) || price < 0) return { toast: 'That price does not look right.' }

  // Cycle the palette so a new pack never matches the one before it.
  const count = await prisma.pack.count({ where: { userId: user.id, archived: false } })

  await prisma.pack.create({
    data: {
      userId: user.id,
      name,
      teacher: teacher || 'No teacher',
      total,
      price: price.toFixed(2),
      hue: count % 3,
      expiresAt: expires ? fromDayKey(expires) : null,
      paidOn: fromDayKey(todayKey()),
    },
  })

  revalidatePath('/')
  return { toast: `${name} added.` }
}

/** Currency and calendar are display-only: no stored date or amount changes. */
export async function updateSettings(settings: {
  currency?: string
  calendar?: string
  weekStart?: number | null
}): Promise<ActionResult> {
  const user = await requireUser()

  const data: { currency?: string; calendar?: string; weekStart?: number | null } = {}
  if (settings.currency && settings.currency in CURRENCIES) data.currency = settings.currency
  if (settings.calendar && settings.calendar in CALENDARS) data.calendar = settings.calendar
  if (settings.weekStart !== undefined) {
    // null is meaningful: it means "follow whatever the calendar uses".
    const w = settings.weekStart
    if (w === null || (Number.isInteger(w) && w >= 0 && w <= 6)) data.weekStart = w
  }
  if (!Object.keys(data).length) return { toast: '' }

  await prisma.user.update({ where: { id: user.id }, data })
  revalidatePath('/')
  return { toast: '' }
}
