import { DeviceFrame } from '@/components/DeviceFrame'
import { App } from '@/components/App'
import { getPacks } from '@/lib/data'
import { monthOf, todayKey } from '@/lib/date'

// Sessions are written by server actions and the page reads "today", so this
// must render per request rather than being baked at build time.
export const dynamic = 'force-dynamic'

export default async function Page() {
  const packs = await getPacks()
  // Resolved once on the server and handed down, so the client never computes
  // its own "today" and hydration cannot disagree about the date.
  const today = todayKey()

  return (
    <DeviceFrame>
      <App packs={packs} today={today} month={monthOf(today)} />
    </DeviceFrame>
  )
}
