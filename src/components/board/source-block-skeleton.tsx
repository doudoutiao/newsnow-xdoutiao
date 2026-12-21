import { SOURCE_GRID_CLASS } from "~/components/signalboard/stagger-grid"
import { Skeleton } from "~/components/ui/skeleton"

/**
 * 📌 One source block placeholder mirroring the real card geometry:
 * 3px accent bar, header with icon and two action controls, timeline body.
 */
export function SourceBlockSkeleton() {
  return (
    <div
      data-source-skeleton="true"
      className="flex h-[480px] flex-col overflow-hidden rounded-card border border-line bg-card shadow-card"
      aria-hidden
    >
      <div className="h-[3px] w-full shrink-0 bg-soft" />
      <div className="flex items-start justify-between gap-2 border-b border-line px-space-4 pb-space-3 pt-space-3">
        <div className="flex items-center gap-space-3">
          <Skeleton className="size-8 rounded-control" />
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
        <div className="flex items-center gap-0.5">
          <Skeleton className="size-7 rounded-control" />
          <Skeleton className="size-7 rounded-control" />
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-space-2 pb-space-3 pt-space-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="flex flex-col gap-2 border-b border-line px-2 py-2.5 last:border-b-0"
          >
            <div className="flex gap-2">
              <Skeleton className="h-3 w-10" />
              <Skeleton className="h-3 w-14" />
            </div>
            <Skeleton className="h-4 w-[94%]" />
            {index % 2 === 0 ? <Skeleton className="h-4 w-[68%]" /> : null}
          </div>
        ))}
      </div>
    </div>
  )
}

/** 📌 Grid of source block placeholders. */
export function SourceGridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div className={SOURCE_GRID_CLASS}>
      {Array.from({ length: count }).map((_, index) => (
        <SourceBlockSkeleton key={index} />
      ))}
    </div>
  )
}
