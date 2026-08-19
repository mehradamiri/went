import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/client'

// Next dev reloads this module on every edit; without the global cache each
// reload would open a fresh pool and exhaust the database's connection limit.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

function createClient() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error(
      'DATABASE_URL is not set. Copy .env.example to .env and fill it in.',
    )
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) })
}

export const prisma = globalForPrisma.prisma ?? createClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
