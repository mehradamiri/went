'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { type AuthState, signIn, signUp } from '@/app/login/actions'
import { DeviceFrame } from './DeviceFrame'

export function AuthForm({ mode }: { mode: 'signin' | 'signup' }) {
  const isSignup = mode === 'signup'
  const [state, action, pending] = useActionState<AuthState, FormData>(
    isSignup ? signUp : signIn,
    {},
  )

  return (
    <DeviceFrame>
      <div className="screen">
        <div className="scroll gate">
          <div className="gatehead">
            <div className="kicker">Class packs</div>
            <h1>{isSignup ? 'Start tracking' : 'Welcome back'}</h1>
            <p>
              {isSignup
                ? 'One account holds your packs, your currency, and your calendar.'
                : 'Sign in to see how many sessions you have left.'}
            </p>
          </div>

          <form action={action}>
            {isSignup && (
              <div className="field">
                <label htmlFor="name">Your name</label>
                <input id="name" name="name" autoComplete="name" placeholder="Optional" />
              </div>
            )}

            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
              />
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                required
                minLength={isSignup ? 8 : undefined}
                placeholder={isSignup ? 'At least 8 characters' : ''}
              />
            </div>

            {state.error && <p className="formerror">{state.error}</p>}

            <button className="go" type="submit" disabled={pending}>
              {pending ? 'One moment…' : isSignup ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <p className="swap">
            {isSignup ? (
              <>
                Already have an account? <Link href="/login">Sign in</Link>
              </>
            ) : (
              <>
                New here? <Link href="/login?mode=signup">Create an account</Link>
              </>
            )}
          </p>
        </div>
      </div>
    </DeviceFrame>
  )
}
