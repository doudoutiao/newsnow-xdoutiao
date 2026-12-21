import { cn } from "~/lib/utils"

/**
 * 🎨 Top-edge progress hairline shown while the board is fetching.
 * Local, non-blocking feedback: it fades in at the viewport top edge and never
 * shifts layout or interrupts reading.
 */
export function RefreshProgress({ active }: { active: boolean }) {
  return (
    <div
      role="progressbar"
      aria-label="正在刷新看板"
      aria-hidden={!active}
      data-refresh-progress={active ? "active" : "idle"}
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-40 h-[2px] overflow-hidden transition-opacity duration-hover ease-out",
        active ? "opacity-100" : "opacity-0",
      )}
    >
      <div className="absolute inset-0 bg-accent/15" />
      {active
        ? <div className="sb-progress-run absolute inset-y-0 left-0 w-1/4 rounded-pill bg-accent/70" />
        : null}
    </div>
  )
}
