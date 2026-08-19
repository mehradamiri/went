import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/client'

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
    price: '360',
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
    price: '250',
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
    price: '380',
    prior: 2,
    hue: 2,
    expiresAt: monthsOut(4),
    paidOn: daysAgo(18),
    attended: [12],
  },
]

async function main() {
  // Idempotent: re-seeding a deployed database replaces the demo rows rather
  // than stacking a second copy of every pack on top.
  await prisma.session.deleteMany()
  await prisma.pack.deleteMany()

  for (const { attended, ...pack } of packs) {
    await prisma.pack.create({
      data: {
        ...pack,
        sessions: { create: attended.map((n) => ({ date: daysAgo(n) })) },
      },
    })
  }

  console.log(`Seeded ${packs.length} packs.`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
