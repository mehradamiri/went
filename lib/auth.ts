import 'server-only'
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { cookies } from 'next/headers'
import { prisma } from './prisma'

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: string,
  keylen: number,
) => Promise<Buffer>

const COOKIE = 'cpt_session'
const SESSION_DAYS = 30
const KEYLEN = 64

/**
 * scrypt from node's standard library rather than bcrypt or argon2: those ship
 * native binaries, and this bundle is built on macOS and run on Linux. A
 * missing `.node` file at boot is exactly the failure mode we already hit once
 * with Next's SWC binary.
 */
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex')
  const key = await scryptAsync(password, salt, KEYLEN)
  return `${salt}:${key.toString('hex')}`
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, keyHex] = stored.split(':')
  if (!salt || !keyHex) return false

  const expected = Buffer.from(keyHex, 'hex')
  const actual = await scryptAsync(password, salt, expected.length)
  // Constant-time so a wrong password cannot be narrowed down by timing.
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

/** Only the hash is stored, so the table is useless to an attacker who reads it. */
function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000)

  await prisma.session.create({
    data: { tokenHash: hashToken(token), userId, expiresAt },
  })

  const jar = await cookies()
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  })
}

export type CurrentUser = {
  id: string
  email: string
  name: string | null
  currency: string
  calendar: string
  weekStart: number | null
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token) return null

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  })

  if (!session || session.expiresAt < new Date()) return null

  const { id, email, name, currency, calendar, weekStart } = session.user
  return { id, email, name, currency, calendar, weekStart }
}

export async function destroySession() {
  const jar = await cookies()
  const token = jar.get(COOKIE)?.value

  if (token) {
    // deleteMany, not delete: an already-expired or swept row must not throw.
    await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } })
  }
  jar.delete(COOKIE)
}
