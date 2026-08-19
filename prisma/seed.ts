import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/client'
import { hashPassword } from './seed-password'

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
})

/** Day key N days before today, so the seed always looks recently used. */
function daysAgo(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return new Date(
    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()),
  )
}

function monthsOut(n: number) {
  const d = new Date()
  d.setMonth(d.getMonth() + n)
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
}

const packs = [
  {
    name: 'Vinyasa yoga',
    teacher: 'Studio Norte',
    total: 30,
    price: 360,
    prior: 6,
    hue: 0,
    expiresAt: monthsOut(3),
    paidOn: daysAgo(78),
    attended: [15, 13, 8, 6, 1],
  },
  {
    name: 'Guitar',
    teacher: 'Marco Ruiz',
    total: 10,
    price: 250,
    prior: 5,
    hue: 1,
    expiresAt: monthsOut(1),
    paidOn: daysAgo(42),
    attended: [14, 7],
  },
  {
    name: 'Spanish B2',
    teacher: 'Lucía Marín',
    total: 20,
    price: 380,
    prior: 2,
    hue: 2,
    expiresAt: monthsOut(4),
    paidOn: daysAgo(18),
    attended: [12],
  },
]

const DEMO_EMAIL = process.env.SEED_EMAIL ?? 'demo@example.com'
const DEMO_PASSWORD = process.env.SEED_PASSWORD ?? 'classpack123'
const DEMO_CURRENCY = process.env.SEED_CURRENCY ?? 'USD'
const DEMO_CALENDAR = process.env.SEED_CALENDAR ?? 'gregorian'

/**
 * Prices are stored as plain numbers, so the demo amounts have to match the
 * demo currency: 360 is a believable dollar price and an absurd Toman one.
 */
const SCALE = DEMO_CURRENCY === 'IRT' ? 10_000 : 1

async function main() {
  // Idempotent: re-seeding a deployed database replaces the demo account's
  // rows rather than stacking a second copy of every pack on top. Only this
  // account is touched, so real sign-ups are never clobbered.
  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {
      passwordHash: await hashPassword(DEMO_PASSWORD),
      currency: DEMO_CURRENCY,
      calendar: DEMO_CALENDAR,
    },
    create: {
      email: DEMO_EMAIL,
      name: 'Demo',
      passwordHash: await hashPassword(DEMO_PASSWORD),
      currency: DEMO_CURRENCY,
      calendar: DEMO_CALENDAR,
    },
  })

  await prisma.pack.deleteMany({ where: { userId: user.id } })

  for (const { attended, ...pack } of packs) {
    await prisma.pack.create({
      data: {
        ...pack,
        price: (pack.price * SCALE).toFixed(2),
        userId: user.id,
        attendances: { create: attended.map((n) => ({ date: daysAgo(n) })) },
      },
    })
  }

  console.log(`Seeded ${packs.length} packs for ${DEMO_EMAIL} (${DEMO_CURRENCY}, ${DEMO_CALENDAR}).`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
