'use client'

import type { CalendarCell, PackView, buildSummary } from '@/lib/packs'

export function MonthScreen({
  packs,
  summary,
  monthLabel,
  weekdays,
  cells,
}: {
  packs: PackView[]
  summary: ReturnType<typeof buildSummary>
  monthLabel: string
  weekdays: string[]
  cells: CalendarCell[]
}) {
  return (
    <div className="scroll">
      <header className="head" style={{ display: 'block' }}>
        <h1>{monthLabel}</h1>
        <div className="sub">
          {summary.monthSessions} session{summary.monthSessions === 1 ? '' : 's'} ·{' '}
          <bdi>{summary.monthSpend}</bdi> used
        </div>
      </header>

      <section className="calendar">
        <div className="calgrid dow" aria-hidden>
          {weekdays.map((w, i) => (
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
            <span><bdi>{p.monthSpend}</bdi></span>
          </div>
        </div>
      ))}
    </div>
  )
}
