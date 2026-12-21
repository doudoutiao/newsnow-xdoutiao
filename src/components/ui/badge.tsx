import * as React from "react"
import { type VariantProps, cva } from "class-variance-authority"

import { cn } from "~/lib/utils"

/**
 * 📌 Generic badge (shadcn convention: shared primitives under components/ui, variants via cva).
 * Semantic colors follow tokens.css --color-*; no new hues are introduced.
 */
const badgeVariants = cva(
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-micro font-medium transition-colors duration-fast",
  {
    variants: {
      variant: {
        default: "border-line bg-soft text-ink-2",
        accent: "border-accent/25 bg-accent/10 text-ink",
        money: "border-money/25 bg-money/10 text-ink",
        warn: "border-warn/30 bg-warn/10 text-warn",
        outline: "border-line-strong bg-transparent text-muted",
        up: "border-up/25 bg-up/10 text-up",
        down: "border-down/25 bg-down/10 text-down",
      },
    },
    defaultVariants: { variant: "default" },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
  VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { badgeVariants }
