'use server'

import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { createSession, destroySession, hashPassword, verifyPassword } from '@/lib/auth'

export type AuthState = { error?: string }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')

  if (!email || !password) return { error: 'Enter your email and password.' }

  const user = await prisma.user.findUnique({ where: { email } })

  // Same message either way — telling the difference would let anyone probe
  // which email addresses have accounts.
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: 'That email and password do not match.' }
  }

  await createSession(user.id)
  redirect('/')
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const name = String(formData.get('name') ?? '').trim()
  const password = String(formData.get('password') ?? '')

  if (!EMAIL.test(email)) return { error: 'That does not look like an email address.' }
  if (password.length < 8) return { error: 'Use at least 8 characters for the password.' }

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) return { error: 'There is already an account with that email.' }

  const user = await prisma.user.create({
    data: { email, name: name || null, passwordHash: await hashPassword(password) },
  })

  await createSession(user.id)
  redirect('/')
}

export async function signOut() {
  await destroySession()
  redirect('/login')
}
