import * as React from "react"

import { cn } from "~/lib/utils"

/**
 * 🎨 Filter and category tabs
 * ---------------------------------------------------------------------------
 * Form: segmented pills (not a dropdown, not a horizontal scrollbar).
 * Active state is a soft inset fill with a faint border; counts sit after the label in tabular digits.
 */
export interface FilterTab {
  id: string
  label: string
  count?: number
}

export interface FilterTabsProps extends React.HTMLAttributes<HTMLDivElement> {
  tabs: FilterTab[]
  value: string
  onValueChange: (id: string) => void
  label?: string
  size?: "sm" | "default"
}

export function FilterTabs({
  tabs,
  value,
  onValueChange,
  label = "分类筛选",
  size = "default",
  className,
  ...props
}: FilterTabsProps) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn("flex flex-wrap items-center gap-1.5", className)}
      {...props}
    >
      {tabs.map((tab) => {
        const active = tab.id === value
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            title={tab.label}
            onClick={() => onValueChange(tab.id)}
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-pill border transition-[color,background-color,border-color] duration-fast ease-out",
              size === "sm" ? "h-7 px-2.5 text-label" : "h-[30px] px-3 text-dense",
              active
                ? "border-accent/25 bg-accent/[0.09] text-ink"
                : "border-line bg-card text-muted hover:border-line-strong hover:text-ink-2",
            )}
          >
            {tab.label}
            {tab.count !== undefined
              ? (
                  <span className="text-micro tnum text-muted">{tab.count}</span>
                )
              : null}
          </button>
        )
      })}
    </div>
  )
}
