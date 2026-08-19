import 'server-only'
import { prisma } from './prisma'
import { toDayKey } from './date'
import type { PackRecord } from './packs'

/**
 * Flatten Prisma's rows into the plain, JSON-safe shape the client screens
 * take: `Decimal` money becomes a number and every date becomes a day key, so
 * nothing downstream has to know how the columns are stored.
 */
export async function getPacks(userId: string): Promise<PackRecord[]> {
  const packs = await prisma.pack.findMany({
    where: { userId, archived: false },
    orderBy: { createdAt: 'asc' },
    include: { attendances: { orderBy: { date: 'asc' } } },
  })

  return packs.map((p) => ({
    id: p.id,
    name: p.name,
    teacher: p.teacher,
    total: p.total,
    price: Number(p.price),
    prior: p.prior,
    hue: p.hue,
    expiresAt: p.expiresAt ? toDayKey(p.expiresAt) : null,
    paidOn: p.paidOn ? toDayKey(p.paidOn) : null,
    days: p.attendances.map((s) => toDayKey(s.date)),
  }))
}
