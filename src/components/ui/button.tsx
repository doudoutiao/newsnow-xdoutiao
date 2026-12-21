import * as React from "react"
import { type VariantProps, cva } from "class-variance-authority"

import { cn } from "~/lib/utils"

/**
 * 📌 Generic button (shadcn convention + cva variants).
 * Restraint: default buttons are "outline + soft fill" with no gradients, glow or bounce;
 * hover only changes border and text colors.
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-control border text-dense font-medium transition-[color,background-color,border-color,opacity,transform] duration-fast ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        default: "border-line-strong bg-soft text-ink-2 hover:text-ink hover:border-accent/40",
        accent: "border-accent/30 bg-accent/[0.12] text-ink hover:bg-accent/[0.18]",
        ghost: "border-transparent bg-transparent text-muted hover:text-ink-2 hover:bg-soft",
        outline: "border-line bg-transparent text-ink-2 hover:text-ink hover:border-line-strong",
      },
      size: {
        sm: "h-7 px-3 text-label",
        default: "h-8 px-4",
        lg: "h-9 px-5",
        icon: "h-8 w-8 p-0",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />
}

export { buttonVariants }
