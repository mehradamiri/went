'use client'

import { useOptimistic, useTransition } from 'react'
import { updateSettings } from '@/app/actions'
import { signOut } from '@/app/login/actions'
import { CURRENCIES, type CurrencyCode } from '@/lib/currency'
import { type CalendarId, WEEK_START_CHOICES } from '@/lib/calendar'

const CALENDAR_CHOICES: { id: CalendarId; label: string; hint: string }[] = [
  { id: 'gregorian', label: 'Gregorian', hint: 'January – December' },
  { id: 'jalali', label: 'Jalali · جلالی', hint: 'فروردین – اسفند · Solar Hijri' },
]

export function SettingsSheet({
  currency,
  calendarId,
  weekStartSetting,
  userName,
  onClose,
}: {
  currency: string
  calendarId: CalendarId
  weekStartSetting: number | null
  userName: string
  onClose: () => void
}) {
  const [, start] = useTransition()

  // Reflect the choice immediately and keep every button live. Disabling the
  // group while a save is in flight silently swallowed the next tap, so
  // picking a currency and a calendar back to back only saved the first.
  const [shown, choose] = useOptimistic(
    { currency, calendar: calendarId as string, weekStart: weekStartSetting },
    (
      state,
      patch: { currency?: string; calendar?: string; weekStart?: number | null },
    ) => ({ ...state, ...patch }),
  )

  const save = (patch: { currency?: string; calendar?: string; weekStart?: number | null }) =>
    start(async () => {
      choose(patch)
      await updateSettings(patch)
    })

  return (
    <div
      className="sheet"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <form onSubmit={(e) => e.preventDefault()}>
        <h2>Settings</h2>
        <p className="who-mini">{userName}</p>

        <div className="field">
          <label>Currency</label>
          <div className="choices">
            {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
              <button
                key={code}
                type="button"
                className="choice"
                aria-pressed={shown.currency === code}
                onClick={() => save({ currency: code })}
              >
                <span>
                  {CURRENCIES[code].label}
                  <small>
                    {CURRENCIES[code].suffix
                      ? `1,250,000 ${CURRENCIES[code].symbol}`
                      : `${CURRENCIES[code].symbol}125.00`}
                  </small>
                </span>
                {shown.currency === code && <span className="tick">✓</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>Calendar</label>
          <div className="choices">
            {CALENDAR_CHOICES.map((c) => (
              <button
                key={c.id}
                type="button"
                className="choice"
                aria-pressed={shown.calendar === c.id}
                onClick={() => save({ calendar: c.id })}
              >
                <span>
                  {c.label}
                  <small>{c.hint}</small>
                </span>
                {shown.calendar === c.id && <span className="tick">✓</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>Week starts on</label>
          <div className="choices">
            {WEEK_START_CHOICES.map((w) => (
              <button
                key={w.value}
                type="button"
                className="choice"
                aria-pressed={shown.weekStart === w.value}
                onClick={() => save({ weekStart: w.value })}
              >
                <span>
                  {w.label}
                  <small>{w.hint}</small>
                </span>
                {shown.weekStart === w.value && <span className="tick">✓</span>}
              </button>
            ))}
            <button
              type="button"
              className="choice"
              aria-pressed={shown.weekStart === null}
              onClick={() => save({ weekStart: null })}
            >
              <span>
                Follow the calendar
                <small>Saturday for Jalali, Sunday for Gregorian</small>
              </span>
              {shown.weekStart === null && <span className="tick">✓</span>}
            </button>
          </div>
        </div>

        <button className="cancel" type="button" onClick={onClose}>
          Done
        </button>
        <button className="signout" type="button" onClick={() => signOut()}>
          Sign out
        </button>
      </form>
    </div>
  )
}
