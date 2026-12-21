import * as React from "react"

import { cn } from "~/lib/utils"

/**
 * 🎨 Board header
 * ---------------------------------------------------------------------------
 * Title block on the left (eyebrow / title / question), one pill group on the right
 * (updated time, status, refresh, filters).
 */
export interface BoardHeaderProps extends React.HTMLAttributes<HTMLElement> {
  eyebrow?: string
  title: string
  question?: string
  children?: React.ReactNode
  updated?: string
  live?: boolean
}

export function BoardHeader({
  eyebrow,
  title,
  question,
  children,
  updated,
  live,
  className,
  ...props
}: BoardHeaderProps) {
  return (
    <header
      className={cn(
        "mb-space-8 flex flex-wrap items-end justify-between gap-6 border-b border-line pb-space-6",
        className,
      )}
      {...props}
    >
      <div className="min-w-0">
        {eyebrow
          ? (
              <p className="text-micro font-medium tracking-[0.12em] text-muted">{eyebrow}</p>
            )
          : null}
        <h1 className="mt-1 text-display font-semibold text-ink">{title}</h1>
        {question
          ? (
              <p className="mt-2 max-w-[60ch] text-dense leading-relaxed text-ink-2">{question}</p>
            )
          : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {updated
          ? (
              <span className="inline-flex h-[30px] items-center gap-1.5 rounded-pill border border-line bg-card px-3 text-dense text-muted">
                {live ? <span className="size-1.5 rounded-full bg-live animate-sb-breathe" aria-hidden /> : null}
                {updated}
              </span>
            )
          : null}
        {children}
      </div>
    </header>
  )
}
