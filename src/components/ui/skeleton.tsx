import * as React from "react"

import { cn } from "~/lib/utils"

/**
 * 📌 Generic skeleton (shadcn convention).
 * Skeleton sizes match final content; loading never flashes a zero or shows a full-page spinner.
 */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden
      className={cn(
        "rounded-md bg-ink/[0.06] bg-gradient-to-r from-ink/[0.06] via-ink/[0.10] to-ink/[0.06] bg-[length:200%_100%] animate-sb-shimmer",
        className,
      )}
      {...props}
    />
  )
}

export { Skeleton as default }
