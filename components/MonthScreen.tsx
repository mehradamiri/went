'use client'

import { WEEKDAYS, type CalendarCell, type PackView, type buildSummary } from '@/lib/packs'

export function MonthScreen({
  packs,
  summary,
  monthLabel,
  cells,
}: {
  packs: PackView[]
  summary: ReturnType<typeof buildSummary>
  monthLabel: string
  cells: CalendarCell[]
}) {
  return (
    <div className="scroll">
      <header className="head" style={{ display: 'block' }}>
        <h1>{monthLabel}</h1>
        <div className="sub">
          {summary.monthSessions} session{summary.monthSessions === 1 ? '' : 's'} ·{' '}
          {summary.monthSpend} used
        </div>
      </header>

      <section className="calendar">
        <div className="calgrid dow" aria-hidden>
          {WEEKDAYS.map((w, i) => (
            <div key={i}>{w}</div>
          ))}
        </div>
        <div className="calgrid">
          {cells.map((c) => (
            <div
              key={c.key}
              className={[
                'cell',
                c.dots.length ? 'hit' : '',
                c.isToday ? 'today' : '',
                c.isFuture ? 'future' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <b>{c.day ?? ''}</b>
              <div className="dots">
                {c.dots.map((bg, i) => (
                  <i key={i} style={{ background: bg }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {packs.map((p) => (
        <div className="row" key={p.id}>
          <div className="lhs">
            <i style={{ background: p.color }} />
            <span>{p.name}</span>
          </div>
          <div className="rhs">
            <b style={{ color: p.color }}>{p.monthCount}</b>
            <span>{p.monthSpend}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
