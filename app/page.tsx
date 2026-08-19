import { redirect } from 'next/navigation'
import { DeviceFrame } from '@/components/DeviceFrame'
import { App } from '@/components/App'
import { getPacks } from '@/lib/data'
import { getCurrentUser } from '@/lib/auth'
import { getCalendar, resolveWeekStart } from '@/lib/calendar'
import { todayKey } from '@/lib/date'

// Sessions are written by server actions and the page reads "today", so this
// must render per request rather than being baked at build time.
export const dynamic = 'force-dynamic'

export default async function Page() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const packs = await getPacks(user.id)
  // Resolved once on the server and handed down, so the client never computes
  // its own "today" and hydration cannot disagree about the date.
  const today = todayKey()
  const cal = getCalendar(user.calendar)
  const weekStart = resolveWeekStart(cal, user.weekStart)

  return (
    <DeviceFrame>
      <App
        packs={packs}
        today={today}
        month={cal.monthKeyOf(today)}
        calendarId={cal.id}
        currency={user.currency}
        weekStart={weekStart}
        weekStartSetting={user.weekStart}
        userName={user.name ?? user.email}
      />
    </DeviceFrame>
  )
}
