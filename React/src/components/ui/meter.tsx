/** Thin 0–100 bar. The number itself is always printed next to it, so it is hidden from assistive tech. */
export function Meter({ value }: { value: number }) {
  return (
    <div aria-hidden="true" className="h-1 w-full overflow-hidden rounded-sm bg-muted">
      <div className="h-full bg-muted-foreground" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}
