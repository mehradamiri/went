'use client'

import type { PackView } from '@/lib/packs'

export function DetailScreen({
  pack: p,
  onBack,
  onLog,
  onSetUsed,
}: {
  pack: PackView
  onBack: () => void
  onLog: (id: string) => void
  onSetUsed: (id: string, n: number) => void
}) {
  return (
    <div className="scroll tight">
      <button className="back" onClick={onBack}>
        <em>‹</em> Packs
      </button>

      <header className="detailhead">
        <div className="ring big" style={{ background: p.ring }}>
          <div>
            <b style={{ color: p.color }}>{p.left}</b>
            <span>left</span>
          </div>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="name">{p.name}</div>
          <div className="who">{p.teacher}</div>
          <div className="ends">{p.expiry}</div>
        </div>
      </header>

      <section className="card">
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <div className="caps">Every session</div>
          <div style={{ font: '700 12px/1 var(--font-app)', color: '#8a7860' }}>
            tap to fill or clear
          </div>
        </div>

        <div className="bubbles">
          {p.ticks.map((filled, i) => (
            <button
              key={i}
              className="bubble"
              // Tapping a filled bubble clears back to it; tapping an empty one
              // fills through it. Both land on the same "set used to N" call.
              onClick={() => onSetUsed(p.id, filled ? i : i + 1)}
              aria-pressed={filled}
              aria-label={`Session ${i + 1}`}
              style={
                filled
                  ? {
                      background: p.color,
                      borderColor: p.color,
                      color: '#fff',
                      boxShadow: `0 3px 0 ${p.shadow}`,
                    }
                  : undefined
              }
            >
              {i + 1}
            </button>
          ))}
        </div>

        <div style={{ font: '700 13px/1.5 var(--font-app)', color: '#7a6a52' }}>
          {p.used} gone · {p.monthCount} this month
        </div>
      </section>

      <section className="card">
        <div className="caps">The money</div>
        <div className="moneyrow">
          <span>
            {p.paidOn} · {p.total} sessions
          </span>
          <b><bdi>{p.price}</bdi></b>
        </div>
        <div className="hr" />
        <div className="moneyrow">
          <span>
            <bdi>{p.per}</bdi> a session · <bdi>{p.usedMoney}</bdi> used
          </span>
          <b className="good"><bdi>{p.leftMoney}</bdi> left</b>
        </div>
      </section>

      <button
        className="go tall"
        onClick={() => onLog(p.id)}
        disabled={p.isDone || p.loggedToday}
        style={{ background: p.color, boxShadow: `0 5px 0 ${p.shadow}` }}
      >
        {p.isDone ? 'Pack finished' : p.loggedToday ? 'Marked today' : 'I went today'}
      </button>
    </div>
  )
}
