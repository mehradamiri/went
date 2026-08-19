'use client'

export function Toast({ text, onUndo }: { text: string; onUndo?: () => void }) {
  return (
    <div className="toast" role="status" aria-live="polite">
      <span>{text}</span>
      {onUndo && <button onClick={onUndo}>Undo</button>}
    </div>
  )
}
