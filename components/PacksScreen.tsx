'use client'

import { isLongAmount } from '@/lib/currency'
import type { PackView, buildSummary } from '@/lib/packs'

export function PacksScreen({
  packs,
  summary,
  monthLabel,
  onOpen,
  onLog,
  onAdd,
  onSettings,
}: {
  packs: PackView[]
  summary: ReturnType<typeof buildSummary>
  monthLabel: string
  onOpen: (id: string) => void
  onLog: (id: string) => void
  onAdd: () => void
  onSettings: () => void
}) {
  return (
    <div className="scroll">
      <header className="head">
        <div>
          <h1>{monthLabel}</h1>
          <div className="sub">
            {summary.activeCount} pack{summary.activeCount === 1 ? '' : 's'} going
          </div>
        </div>
        <div className="headtools">
          <div className="streak">
            <i />
            <span>{summary.streak} wks</span>
          </div>
          <button className="gear" onClick={onSettings} aria-label="Settings">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="2.2" />
              <path
                d="M12 2.5v2.2M12 19.3v2.2M21.5 12h-2.2M4.7 12H2.5M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6M18.7 18.7l-1.6-1.6M6.9 6.9L5.3 5.3"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </header>

      <div className="tiles">
        <div className="tile green">
          <b>{summary.monthSessions}</b>
          <span>sessions gone</span>
        </div>
        <div className="tile plain">
          <b className={isLongAmount(summary.monthSpend) ? 'long' : undefined}>
            <bdi>{summary.monthSpend}</bdi>
          </b>
          <span>used up</span>
        </div>
      </div>

      {packs.length === 0 && (
        <p className="empty">
          Nothing tracked yet. Add the pack you already paid for and start
          marking the classes you actually go to.
        </p>
      )}

      {packs.map((p) => (
        <article className="card" key={p.id}>
          <button className="packhead" onClick={() => onOpen(p.id)}>
            <div className="ring" style={{ background: p.ring }}>
              <div>
                <b style={{ color: p.color }}>{p.left}</b>
                <span>left</span>
              </div>
            </div>
            <div className="packmeta">
              <div className="name">{p.name}</div>
              <div className="who">
                {p.teacher} · {p.expiry}
              </div>
              <div className="pill">
                <bdi>{p.usedMoney}</bdi> of <bdi>{p.price}</bdi> used
              </div>
            </div>
          </button>

          <div className="strip" aria-hidden>
            {p.ticks.map((filled, i) => (
              <i key={i} style={{ background: filled ? p.color : p.soft }} />
            ))}
          </div>

          <button
            className="go"
            onClick={() => onLog(p.id)}
            disabled={p.isDone || p.loggedToday}
            style={{ background: p.color, boxShadow: `0 4px 0 ${p.shadow}` }}
          >
            {p.isDone ? 'Pack finished' : p.loggedToday ? 'Marked today' : 'I went today'}
          </button>
        </article>
      ))}

      <button className="add" onClick={onAdd}>
        Add a pack
      </button>
    </div>
  )
}
