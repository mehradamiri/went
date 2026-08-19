/**
 * The app is laid out as a single narrow column — that came from the design's
 * phone artboard, but nothing here pretends to be a phone: no bezel, no fake
 * status bar, no home indicator. On a desktop it is a centred column on the
 * page background; on a phone it simply fills the viewport.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="stage">
      <div className="app">{children}</div>
    </div>
  )
}
