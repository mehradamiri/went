'use client'

import { useEffect, useOptimistic, useRef, useState, useTransition } from 'react'
import type { DayKey } from '@/lib/date'
import { type CalendarId, type Weekday, getCalendar, weekdayLabels } from '@/lib/calendar'
import {
  type PackRecord,
  type ViewContext,
  buildCalendar,
  buildPackView,
  buildSummary,
} from '@/lib/packs'
import { SettingsSheet } from './SettingsSheet'
import { type ActionResult, logToday, setUsed, undoToday } from '@/app/actions'
import { PacksScreen } from './PacksScreen'
import { MonthScreen } from './MonthScreen'
import { DetailScreen } from './DetailScreen'
import { AddPackSheet } from './AddPackSheet'
import { Toast } from './Toast'

type Screen = 'list' | 'month' | 'detail'

/** Applied locally the instant a button is pressed, then replaced by the
 *  server's answer when `revalidatePath` streams the real rows back. */
type Optimistic =
  | { type: 'log'; packId: string }
  | { type: 'undo'; packId: string }
  | { type: 'setUsed'; packId: string; n: number }

export function App({
  packs: serverPacks,
  today,
  month,
  calendarId,
  currency,
  weekStart,
  weekStartSetting,
  userName,
}: {
  packs: PackRecord[]
  today: DayKey
  month: string
  calendarId: CalendarId
  currency: string
  weekStart: Weekday
  weekStartSetting: number | null
  userName: string
}) {
  const [screen, setScreen] = useState<Screen>('list')
  const [openId, setOpenId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [toast, setToast] = useState<{ text: string; packId?: string } | null>(null)
  const [, startTransition] = useTransition()
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [packs, applyOptimistic] = useOptimistic(
    serverPacks,
    (state: PackRecord[], op: Optimistic) =>
      state.map((p) => {
        if (p.id !== op.packId) return p

        if (op.type === 'log') {
          if (p.days.includes(today) || p.prior + p.days.length >= p.total) return p
          return { ...p, days: [...p.days, today] }
        }
        if (op.type === 'undo') {
          return { ...p, days: p.days.filter((d) => d !== today) }
        }

        // setUsed: trim from the newest sessions, then dip into `prior`.
        const target = Math.max(0, Math.min(op.n, p.total))
        const days = [...p.days].sort()

        if (target >= p.prior + days.length) {
          // Mirror the server's backfill exactly — real day keys walking back
          // from today, skipping ones already taken. Placeholder keys would
          // land outside the month and flash a wrong "this month" count until
          // the revalidated data arrived.
          const taken = new Set(days)
          const extra: string[] = []
          const cursor = new Date(`${today}T00:00:00.000Z`)
          while (days.length + extra.length + p.prior < target) {
            const key = cursor.toISOString().slice(0, 10)
            if (!taken.has(key)) extra.push(key)
            cursor.setUTCDate(cursor.getUTCDate() - 1)
          }
          return { ...p, days: [...days, ...extra] }
        }

        const keep = Math.max(0, target - p.prior)
        return { ...p, days: days.slice(0, keep), prior: Math.min(p.prior, target) }
      }),
  )

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  function flash(text: string, packId?: string) {
    if (timer.current) clearTimeout(timer.current)
    if (!text) return setToast(null)
    setToast({ text, packId })
    timer.current = setTimeout(() => setToast(null), 4200)
  }

  /** Every mutation goes through here so the optimistic edit and the server
   *  call live inside the same transition — otherwise React discards the
   *  optimistic state before the action resolves. */
  function run(op: Optimistic, call: () => Promise<ActionResult>) {
    startTransition(async () => {
      applyOptimistic(op)
      try {
        const res = await call()
        flash(res.toast, res.undoable ? op.packId : undefined)
      } catch {
        // The optimistic edit is rolled back automatically; say so rather than
        // leaving the tap looking like it silently worked.
        flash('Could not save that — check your connection.')
      }
    })
  }

  const cal = getCalendar(calendarId)
  const ctx: ViewContext = { today, month, cal, currency, weekStart }
  const views = packs.map((p) => buildPackView(p, ctx))
  const summary = buildSummary(views, ctx)
  const open = views.find((p) => p.id === openId) ?? views[0]

  const onLog = (packId: string) =>
    run({ type: 'log', packId }, () => logToday(packId))

  const onUndo = (packId: string) =>
    run({ type: 'undo', packId }, () => undoToday(packId))

  const onSetUsed = (packId: string, n: number) =>
    run({ type: 'setUsed', packId, n }, () => setUsed(packId, n))

  const openPack = (id: string) => {
    setOpenId(id)
    setScreen('detail')
  }

  return (
    <div className="screen">
      {screen === 'list' && (
        <PacksScreen
          packs={views}
          summary={summary}
          monthLabel={cal.monthLabel(month)}
          onOpen={openPack}
          onLog={onLog}
          onAdd={() => setAdding(true)}
          onSettings={() => setSettingsOpen(true)}
        />
      )}

      {screen === 'month' && (
        <MonthScreen
          packs={views}
          summary={summary}
          monthLabel={cal.monthLabel(month, { year: true })}
          weekdays={weekdayLabels(cal, weekStart)}
          cells={buildCalendar(views, ctx)}
        />
      )}

      {screen === 'detail' && open && (
        <DetailScreen
          pack={open}
          onBack={() => setScreen('list')}
          onLog={onLog}
          onSetUsed={onSetUsed}
        />
      )}

      {toast && (
        <Toast
          text={toast.text}
          onUndo={toast.packId ? () => onUndo(toast.packId!) : undefined}
        />
      )}

      <nav className="tabbar">
        <button
          onClick={() => setScreen('list')}
          style={{ color: screen === 'month' ? '#8a7860' : '#2f8f5b' }}
          aria-current={screen !== 'month'}
        >
          <i className="sq" />
          <span>Packs</span>
        </button>
        <button
          onClick={() => setScreen('month')}
          style={{ color: screen === 'month' ? '#2f8f5b' : '#8a7860' }}
          aria-current={screen === 'month'}
        >
          <i className="ci" />
          <span>Month</span>
        </button>
      </nav>

      {adding && (
        <AddPackSheet
          currency={currency}
          onClose={() => setAdding(false)}
          onDone={(text) => {
            setAdding(false)
            flash(text)
          }}
        />
      )}

      {settingsOpen && (
        <SettingsSheet
          currency={currency}
          calendarId={calendarId}
          weekStartSetting={weekStartSetting}
          userName={userName}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  )
}
